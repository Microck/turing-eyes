import { fetchWeight } from "./weights.js"

const load = async (name) => {
  const response = await fetchWeight(name)
  if (!response.ok) throw Error("Missing model file: " + name)
  return response.arrayBuffer()
}

export async function createEngine(index, onProgress) {
  const adapter = await navigator.gpu?.requestAdapter({
    powerPreference: "high-performance",
  })
  if (!adapter) throw Error("WebGPU unavailable. Enable graphics acceleration.")
  const inputSlots = 64 * 9
  const weightSlots = 128 * 9
  const device = await adapter.requestDevice({
    requiredLimits: {
      maxComputeWorkgroupStorageSize: (inputSlots + weightSlots) * 16,
    },
  })
  const pipelines = new Map()
  const projections = new Map()

  const layers = []
  const embeddings = []
  const { rowsPerShard, width } = index.embeddings
  const shardOf = (id) => Math.floor(id / rowsPerShard)
  const scaleBytes = Float32Array.BYTES_PER_ELEMENT
  function buffer(size, bytes) {
    const b = device.createBuffer({
      size,
      usage:
        GPUBufferUsage.STORAGE |
        GPUBufferUsage.COPY_DST |
        GPUBufferUsage.COPY_SRC,
    })
    if (bytes) device.queue.writeBuffer(b, 0, bytes)
    return b
  }
  async function layer(i) {
    const group = "layers." + i + "."
    const bytes = await load(group + "bin")
    const tensors = {}
    for (const [name, [offset, size]] of Object.entries(index[group])) {
      tensors[name] = buffer(size, new Uint8Array(bytes, offset, size))
    }
    layers[i] = tensors
  }
  // Start the next group as soon as the previous upload is queued. A scan
  // can compile and submit completed groups while later layers are loading.
  const groups = []
  async function loadGroup(start) {
    await Promise.all([0, 1, 2, 3].map((offset) => layer(start + offset)))
    onProgress?.(start + 4, 32)
  }
  let ready = Promise.resolve()
  for (let start = 0; start < 32; start += 4) {
    ready = ready.then(() => loadGroup(start))
    groups.push(ready)
  }

  const slots = new Map()
  async function run(ids) {
    const n = ids.length
    // Minimize padded tokens. Larger tiles reuse more weights on ties.
    const rows = Math.ceil(n / 48) * 48 < Math.ceil(n / 64) * 64 ? 48 : 64
    const input = new Float32Array(n * width)
    await Promise.all(
      Array.from(new Set(ids.map(shardOf)), async (shard) => {
        if (embeddings[shard]) return
        const bytes = await load("embed-" + shard + ".bin")
        const count = bytes.byteLength / (scaleBytes + width)
        embeddings[shard] = {
          scales: new Float32Array(bytes, 0, count),
          values: new Int8Array(bytes, count * scaleBytes),
        }
      }),
    )
    ids.forEach((id, t) => {
      const { scales, values } = embeddings[shardOf(id)]
      const row = id % rowsPerShard
      const scale = scales[row]
      for (let j = 0; j < width; j++)
        input[t * width + j] = values[row * width + j] * scale
    })
    const sizes = new Map()
    const counts = new Map()
    // Slots grow in tile-sized increments. Restrict each binding to the real
    // token count because the recurrent shader reads arrayLength.
    function alloc(width) {
      const slot = counts.get(width) ?? 0
      counts.set(width, slot + 1)
      const key = width + ":" + slot
      const size = n * width * 4
      let b = slots.get(key)
      if (!b || b.size < size) {
        b?.destroy()
        b = buffer(Math.ceil(n / 32) * 32 * width * 4)
        slots.set(key, b)
      }
      sizes.set(b, size)
      return b
    }
    let h = alloc(width)
    device.queue.writeBuffer(h, 0, input)
    let encoder, weights
    function dispatch(args, size, groups, body, globals = "") {
      function pipelineFor(source) {
        const bindings = Object.keys(args)
          .map(
            (name, i) =>
              "@group(0) @binding(" +
              i +
              ") var<storage," +
              (name === "outp" ? "read_write" : "read") +
              "> " +
              name +
              ":array<" +
              (name === "packed" ? "u32" : "f32") +
              ">;",
          )
          .join("\n")
        const code =
          bindings +
          globals +
          `
        fn sigmoid(x:f32)->f32 {return 1./(1.+exp(-x));}
        @compute @workgroup_size(${size})
        fn main(@builtin(global_invocation_id) id:vec3u,@builtin(local_invocation_id) lid:vec3u,
                @builtin(workgroup_id) group:vec3u) {
          let i=id.x; let t=id.y; let l=lid.x;
          ${source}
        }`
        let pipeline = pipelines.get(code)
        if (!pipeline) {
          pipeline = device.createComputePipeline({
            layout: "auto",
            compute: { module: device.createShaderModule({ code }) },
          })
          pipelines.set(code, pipeline)
        }
        return pipeline
      }
      const pipeline =
        typeof body === "function" ? body(pipelineFor) : pipelineFor(body)
      const entries = Object.values(args).map((buffer, binding) => ({
        binding,
        resource: { buffer, size: sizes.get(buffer) },
      }))
      const pass = encoder.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(
        0,
        device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries,
        }),
      )
      pass.dispatchWorkgroups(...groups)
      pass.end()
      return args.outp
    }
    function linear(x, name, k, m) {
      const w = weights[name + ".weight"]
      const scale = weights[name + ".weight_scale"]
      if (!scale)
        return dispatch(
          { x, w, outp: alloc(m) },
          32,
          [1, n],
          `
        var sum=0.;
        for(var j=0u;j<2560u;j++){sum+=x[t*2560u+j]*w[i*2560u+j];}
        outp[t*32u+i]=sum;`,
        )
      // Pad the eight vec4s in each shared row to avoid bank conflicts.
      function shader(rows) {
        const lanes = Array.from({ length: rows / 8 }, (_, i) => i)
        const accumulators = (prefix) => lanes.map((i) => prefix + i)
        const left = accumulators("s")
        const right = accumulators("u")
        return `
        let y=lid.y;
        let row=group.y*${rows}u;
        let col=group.x*128u;
        ${[...left, ...right].map((name) => `var ${name}=vec4f(0.);`).join("\n")}
        for(var j=0u;j<${k}u;j+=32u){
          for(var r=0u;r<${rows / 16}u;r++){
            let lane=y+16u*r;
            let a=min(row+lane,arrayLength(&x)/${k}u-1u)*${k}u+j+l*4u;
            xs[lane*9u+l]=vec4f(x[a],x[a+1u],x[a+2u],x[a+3u]);
          }
          for(var r=0u;r<4u;r++){
            let lane=y*2u+l/4u+32u*r;
            let g=(col+lane)*${k / 32}u+j/32u;
            let bits=packed[g*4u+l%4u];
            let dst=lane*9u+(l%4u)*2u;
            let step=scale[g]/16.;
            ws[dst]=vec4f(unpack4xI8((bits<<4u)&0xf0f0f0f0u))*step;
            ws[dst+1u]=vec4f(unpack4xI8(bits&0xf0f0f0f0u))*step;
          }
          workgroupBarrier();
          for(var r=0u;r<8u;r++){
            let b=(l+(y/8u)*64u)*9u+r;
            let block=mat4x4f(ws[b],ws[b+72u],ws[b+144u],ws[b+216u]);
            let a=(y%8u)*9u+r;
            ${left.map((name, i) => `${name}+=xs[a+${i * 72}u]*block;`).join("\n")}
            let block2=mat4x4f(ws[b+288u],ws[b+360u],ws[b+432u],ws[b+504u]);
            ${right.map((name, i) => `${name}+=xs[a+${i * 72}u]*block2;`).join("\n")}
          }
          workgroupBarrier();
        }
        let right=array(${right.join(",")});
        let sums=array(${left.join(",")});
        for(var p=0u;p<${lanes.length}u;p++){
          let token=row+y%8u+8u*p;
          if(token<arrayLength(&outp)/${m}u){
            for(var c=0u;c<4u;c++){
              let channel=col+(y/8u)*64u+l+c*8u;
              outp[token*${m}u+channel]=sums[p][c];
              outp[token*${m}u+channel+32u]=right[p][c];
            }
          }
        }
      `
      }
      return dispatch(
        { x, packed: w, scale, outp: alloc(m) },
        "8,16",
        [m / 128, Math.ceil(n / rows)],
        (compile) => {
          const key = k + ":" + m
          if (!projections.has(key)) {
            // Compile both shapes on the cold scan so a new length never stalls the feed.
            projections.set(key, {
              48: compile(shader(48)),
              64: compile(shader(64)),
            })
          }
          return projections.get(key)[rows]
        },
        `var<workgroup> xs:array<vec4f,${inputSlots}>;var<workgroup> ws:array<vec4f,${weightSlots}>;`,
      )
    }
    function rms(x, name, width, heads = 1, gate = null) {
      const stride = width * heads
      return dispatch(
        {
          x,
          w: weights[name + ".weight"],
          ...(gate ? { gate } : {}),
          outp: alloc(stride),
        },
        128,
        [heads, n],
        `
        let base=t*${stride}u+group.x*${width}u;
        var sum=0.;
        for(var j=l;j<${width}u;j+=128u){let v=x[base+j];sum+=v*v;}
        sums[l]=sum;workgroupBarrier();
        for(var s=64u;s>0u;s/=2u){if(l<s){sums[l]+=sums[l+s];}workgroupBarrier();}
        let inv=inverseSqrt(sums[0]/${width}.+1e-6);
        for(var j=l;j<${width}u;j+=128u){
          let a=base+j;
          outp[a]=x[a]*inv*${gate ? "w[j]*gate[a]*sigmoid(gate[a])" : "(1.+w[j])"};
        }`,
        "var<workgroup> sums:array<f32,128>;",
      )
    }
    function delta(x) {
      const p = "linear_attn."
      const qkv = linear(x, p + "in_proj_qkv", 2560, 8192)
      const z = linear(x, p + "in_proj_z", 2560, 4096)
      const a = linear(x, p + "in_proj_a", 2560, 32)
      const b = linear(x, p + "in_proj_b", 2560, 32)
      const mix = dispatch(
        { qkv, w: weights[p + "conv1d.weight"], outp: alloc(8192) },
        128,
        [64, n],
        `
        var sum=0.;
        for(var j=0u;j<=min(t,3u);j++){sum+=qkv[(t-j)*8192u+i]*w[i*4u+3u-j];}
        outp[t*8192u+i]=sum*sigmoid(sum);`,
      )
      // Each lane owns one column of the recurrent state for a value head.
      const state = dispatch(
        {
          mix,
          a,
          b,
          al: weights[p + "A_log"],
          bias: weights[p + "dt_bias"],
          outp: alloc(4096),
        },
        32,
        [128],
        `
        let head=group.x/4u;
        var mem:array<vec4f,32>;
        for(var row=0u;row<arrayLength(&a)/32u;row++){
          let base=row*8192u+(head/2u)*128u;
          let u=row*32u+head;
          let decay=exp(-exp(al[head])*log(1.+exp(a[u]+bias[head])));
          for(var j=l;j<128u;j+=32u){q[j]=mix[base+j];k[j]=mix[base+2048u+j];}
          workgroupBarrier();
          var kn=1e-6;var qn=1e-6;var pred=0.;
          for(var r=0u;r<32u;r++){
            let j=r*4u;
            let v=mem[r];
            kn+=k[j]*k[j]; qn+=q[j]*q[j]; pred+=v.x*k[j];
            kn+=k[j+1u]*k[j+1u]; qn+=q[j+1u]*q[j+1u]; pred+=v.y*k[j+1u];
            kn+=k[j+2u]*k[j+2u]; qn+=q[j+2u]*q[j+2u]; pred+=v.z*k[j+2u];
            kn+=k[j+3u]*k[j+3u]; qn+=q[j+3u]*q[j+3u]; pred+=v.w*k[j+3u];
          }
          let ki=inverseSqrt(kn);
          let err=(mix[row*8192u+4096u+i]-pred*decay*ki)*sigmoid(b[u])*ki;
          var value=0.;
          for(var r=0u;r<32u;r++){
            let j=r*4u;
            let v=decay*mem[r]+vec4f(k[j],k[j+1u],k[j+2u],k[j+3u])*err;
            mem[r]=v;
            value+=v.x*q[j];value+=v.y*q[j+1u];value+=v.z*q[j+2u];value+=v.w*q[j+3u];
          }
          outp[row*4096u+i]=value*inverseSqrt(qn*128.);
          workgroupBarrier();
        }`,
        "var<workgroup> q:array<f32,128>;var<workgroup> k:array<f32,128>;",
      )
      return linear(
        rms(state, p + "norm", 128, 32, z),
        p + "out_proj",
        4096,
        2560,
      )
    }
    function attention(x) {
      const p = "self_attn."
      const pair = linear(x, p + "q_proj", 2560, 8192)
      const query = dispatch(
        { pair, outp: alloc(4096) },
        256,
        [16, n],
        "outp[t*4096u+i]=pair[t*8192u+group.x*512u+l];",
      )
      function rotate(raw, name, heads) {
        const width = heads * 256
        const norm = rms(raw, p + name + "_norm", 256, heads)
        return dispatch(
          { x: norm, outp: alloc(width) },
          256,
          [heads, n],
          `
          let pos=t*${width}u+i;
          var v=x[pos];
          if(l<64u){
            let angle=f32(t)*pow(1e7,-f32(l%32u)/32.);
            v=v*cos(angle)+x[pos^32u]*select(1.,-1.,l<32u)*sin(angle);
          }
          outp[pos]=v;`,
        )
      }
      const q = rotate(query, "q", 16)
      const k = rotate(linear(x, p + "k_proj", 2560, 1024), "k", 4)
      const v = linear(x, p + "v_proj", 2560, 1024)
      const mix = dispatch(
        { q, k, v, pair, outp: alloc(4096) },
        256,
        [16, n],
        `
        let base=(group.x/4u)*256u;
        for(var r=l;r<=t;r+=256u){
          var score=0.;
          for(var j=0u;j<256u;j++){
            score+=q[t*4096u+group.x*256u+j]*k[r*1024u+base+j];
          }
          scores[r]=score/16.;
        }
        workgroupBarrier();
        var peak=scores[0];
        for(var r=1u;r<=t;r++){peak=max(peak,scores[r]);}
        var total=0.; var sum=0.;
        for(var r=0u;r<=t;r++){
          let w=exp(scores[r]-peak);total+=w;sum+=w*v[r*1024u+base+l];
        }
        outp[t*4096u+i]=sum/total*sigmoid(pair[t*8192u+group.x*512u+256u+l]);`,
        "var<workgroup> scores:array<f32,1024>;",
      )
      return linear(mix, p + "o_proj", 4096, 2560)
    }
    const add = (x, y) =>
      dispatch(
        { x, y, outp: alloc(2560) },
        128,
        [20, n],
        "let j=t*2560u+i;outp[j]=x[j]+y[j];",
      )
    device.pushErrorScope("validation")
    device.pushErrorScope("out-of-memory")
    let output, oom, error
    try {
      encoder = device.createCommandEncoder()
      for (let i = 0; i < 32; i++) {
        // Submitting the full model at once lost the device on longer posts.
        if (i && i % 4 === 0) {
          device.queue.submit([encoder.finish()])
          encoder = device.createCommandEncoder()
        }
        if (i % 4 === 0) await groups[i / 4]
        weights = layers[i]
        if (i) counts.clear()
        const x = rms(h, "input_layernorm", 2560)
        const residual = add(h, i % 4 === 3 ? attention(x) : delta(x))
        const y = rms(residual, "post_attention_layernorm", 2560)
        const gate = linear(y, "mlp.gate_proj", 2560, 9216)
        const up = linear(y, "mlp.up_proj", 2560, 9216)
        const hidden = dispatch(
          { gate, up, outp: alloc(9216) },
          128,
          [72, n],
          "let j=t*9216u+i;outp[j]=gate[j]*sigmoid(gate[j])*up[j];",
        )
        h = add(residual, linear(hidden, "mlp.down_proj", 9216, 2560))
      }
      // The document classifier reads only EOS, the last real row before padding.
      const docBytes = width * Float32Array.BYTES_PER_ELEMENT
      output = device.createBuffer({
        size: docBytes,
        usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
      })
      encoder.copyBufferToBuffer(h, input.byteLength - docBytes, output, 0, docBytes)
      device.queue.submit([encoder.finish()])
    } finally {
      oom = await device.popErrorScope()
      error = await device.popErrorScope()
    }
    if (oom || error) throw Error((oom || error).message)
    await output.mapAsync(GPUMapMode.READ)
    const doc = new Float32Array(output.getMappedRange().slice(0))
    output.destroy()

    return doc
  }
  run.ready = ready
  return run
}
