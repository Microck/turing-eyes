import { useEffect, useRef, type CSSProperties } from "react";

const BAYER_4X4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const INK = {
  shadow: [11, 11, 11], // --canvas
  red: [117, 2, 44], // --signature
  silver: [61, 61, 61], // --art-silver
  highlight: [242, 242, 242], // --ink
} as const;

/** Center x, center y and radius, in plate cells from the top left. */
type Lamp = readonly [x: number, y: number, radius: number];

interface Plate {
  src: string;
  width: number;
  height: number;
  /** Middle ink is red inside this circle and silver outside it. */
  lamp: Lamp;
  /** The lamp follows a mouse over the plate and goes back to its place when the mouse leaves. */
  follows?: boolean;
}

/** A lamp wider than the plate, for artwork that is red everywhere. */
const EVERYWHERE: Lamp = [0, 0, 1e4];

// Sizes and lamps are locked in DESIGN.md 6.3 and brand/web-assets-v2/manifest.json.
const PLATES = {
  seraph: {
    src: "/brand/plates/01-seraph-watch.webp",
    width: 370,
    height: 208,
    lamp: [185, 95, 78],
    follows: true,
  },
  heart: {
    src: "/brand/plates/02-reliquary-heart.webp",
    width: 240,
    height: 300,
    lamp: [120, 129, 54.5],
  },
  wheel: {
    src: "/brand/plates/03-wheel-of-eyes.webp",
    width: 240,
    height: 240,
    lamp: [120.4, 119.9, 23],
  },
  wings: {
    src: "/brand/plates/04-six-wings-closed.webp",
    width: 590,
    height: 295,
    lamp: EVERYWHERE,
  },
  measure: {
    src: "/brand/plates/06-the-measure.webp",
    width: 240,
    height: 240,
    lamp: [120.3, 68.9, 16.8],
  },
} satisfies Record<string, Plate>;

export type PlateId = keyof typeof PLATES;

// ---------- Two renderers, one rule ----------
// A plate holds 33 tones, 0 to 32. Sixteen steps separate two inks, so a cell takes the upper ink when
// the remainder is above its Bayer threshold. Both renderers use whole numbers, so they cannot round
// differently and every cell matches.

const glColor = (ink: readonly number[]) => `vec3(${ink}) / 255.0`;

const VERTEX = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0, 1); }`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;
uniform usampler2D tones;  // one texel per cell, 0 to 32
uniform vec3 lamp;         // center x, center y, radius, in cells from the top left
out vec4 color;

const int BAYER_4X4[16] = int[16](${BAYER_4X4});
const vec3 SHADOW = ${glColor(INK.shadow)};
const vec3 RED = ${glColor(INK.red)};
const vec3 SILVER = ${glColor(INK.silver)};
const vec3 HIGHLIGHT = ${glColor(INK.highlight)};

void main() {
  ivec2 cell = ivec2(gl_FragCoord.x, float(textureSize(tones, 0).y) - gl_FragCoord.y);
  int tone = int(texelFetch(tones, cell, 0).r);
  int threshold = BAYER_4X4[(cell.y & 3) * 4 + (cell.x & 3)];
  int ink = tone / 16 + (tone % 16 > threshold ? 1 : 0);
  if (ink == 0) {
    color = vec4(0.0);
    return;
  }
  vec2 toLamp = vec2(cell) + 0.5 - lamp.xy;
  vec3 middle = dot(toLamp, toLamp) < lamp.z * lamp.z ? RED : SILVER;
  color = vec4(ink == 1 ? middle : HIGHLIGHT, 1.0);
}`;

interface Surface {
  width: number;
  height: number;
  tones: Uint8Array;
  context: CanvasRenderingContext2D;
  /** Where the lamp was drawn last. */
  lamp: Lamp;
}

/** Returns false while the GPU context is lost, so the caller can draw on the CPU instead. */
type GpuDraw = (surface: Surface) => boolean;

function createGpuDraw(): GpuDraw | null {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: false, antialias: false, depth: false });
  if (!gl) return null;

  let lampUniform: WebGLUniformLocation | null;
  let textures: WeakMap<Surface, WebGLTexture>;

  /** Makes everything the context owns. A lost context takes all of it, so this runs again after a restore. */
  const build = () => {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) return false;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.viewport(0, 0, canvas.width, canvas.height);
    lampUniform = gl.getUniformLocation(program, "lamp");
    textures = new WeakMap();
    return true;
  };

  let ready = build();
  if (!ready) return null;
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault(); // Without this the browser never restores the context.
    ready = false;
  });
  canvas.addEventListener("webglcontextrestored", () => (ready = build()));

  return (surface) => {
    if (!ready || gl.isContextLost()) return false;
    const { width, height, tones, context, lamp } = surface;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    let texture = textures.get(surface);
    if (texture) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
    } else {
      texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, width, height, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, tones);
      textures.set(surface, texture);
    }
    gl.uniform3f(lampUniform, ...lamp);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    context.clearRect(0, 0, width, height);
    context.drawImage(canvas, 0, 0);
    return true;
  };
}

/** The same rule on the CPU, for the first frame and for a browser without WebGL2. */
function drawOnCpu({ width, height, tones, context, lamp: [lampX, lampY, radius] }: Surface) {
  const image = context.createImageData(width, height);
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      const tone = tones[i];
      const ink = (tone >> 4) + (tone % 16 > BAYER_4X4[(y & 3) * 4 + (x & 3)] ? 1 : 0);
      if (ink === 0) continue;
      const dx = x + 0.5 - lampX;
      const dy = y + 0.5 - lampY;
      const middle = dx * dx + dy * dy < radius * radius ? INK.red : INK.silver;
      image.data.set(ink === 1 ? middle : INK.highlight, i * 4);
      image.data[i * 4 + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
}

/** One GPU context serves every plate on the page. Undefined until something first needs it. */
let gpuDraw: GpuDraw | null | undefined;

function draw(surface: Surface) {
  if (gpuDraw === undefined) gpuDraw = createGpuDraw();
  if (!gpuDraw?.(surface)) drawOnCpu(surface);
}

/** Safari has no requestIdleCallback. */
const whenIdle = (task: () => void) =>
  "requestIdleCallback" in window ? window.requestIdleCallback(task) : setTimeout(task, 200);

/**
 * Reads the gray plate back into its 33 tones. Rounding also removes the noise some browsers add to canvas
 * reads. Returns null when the image does not load, which leaves the frame empty on the page's own ground.
 */
async function loadSurface({ src, width, height, lamp }: Plate, canvas: HTMLCanvasElement): Promise<Surface | null> {
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
  } catch {
    return null;
  }

  // Decode off screen, so the raw gray plate never shows.
  const reader = document.createElement("canvas");
  reader.width = width;
  reader.height = height;
  const readerContext = reader.getContext("2d", { willReadFrequently: true });
  // Transparent background lets plates sit framelessly over the textured #121212 ground.
  const context = canvas.getContext("2d", { alpha: true });
  if (!readerContext || !context) return null;
  readerContext.drawImage(image, 0, 0);
  const { data } = readerContext.getImageData(0, 0, width, height);
  const tones = Uint8Array.from({ length: width * height }, (_, i) => Math.round((data[i * 4] / 255) * 32));
  return { width, height, tones, context, lamp };
}

/**
 * Moves the lamp toward a mouse in about 300ms. Frames stop as soon as the lamp arrives, so a still
 * pointer costs nothing. Touch and reduced motion keep the lamp parked.
 */
function followPointer(frame: HTMLElement, canvas: HTMLCanvasElement, surface: Surface) {
  const home = surface.lamp;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let position = [home[0], home[1]];
  let target = position;
  let frameId = 0;
  let lastTime = 0;

  const step = (now: number) => {
    const pull = 1 - Math.exp(-Math.min(now - lastTime, 50) / 50);
    lastTime = now;
    position = position.map((value, axis) => value + (target[axis] - value) * pull);
    const arrived = position.every((value, axis) => Math.abs(value - target[axis]) < 0.5);
    if (arrived) position = target;
    // Whole cells keep the circle's edge steady while it moves.
    surface.lamp = [Math.round(position[0]), Math.round(position[1]), home[2]];
    draw(surface);
    frameId = arrived ? 0 : requestAnimationFrame(step);
  };

  const aim = (next: number[]) => {
    target = next;
    // Skip scheduling a frame when the lamp is already parked at the target (e.g. pointerleave under reduced motion).
    if (frameId || position.every((value, axis) => Math.abs(value - next[axis]) < 0.5)) return;
    lastTime = performance.now();
    frameId = requestAnimationFrame(step);
  };

  const controller = new AbortController();
  const { signal } = controller;
  const goHome = () => aim([home[0], home[1]]);
  frame.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch" || reducedMotion.matches) return;
      const box = canvas.getBoundingClientRect();
      aim([
        ((event.clientX - box.left) / box.width) * surface.width,
        ((event.clientY - box.top) / box.height) * surface.height,
      ]);
    },
    { signal },
  );
  frame.addEventListener("pointerleave", goHome, { signal });
  frame.addEventListener("pointercancel", goHome, { signal });
  reducedMotion.addEventListener("change", goHome, { signal });

  return () => {
    controller.abort();
    cancelAnimationFrame(frameId);
  };
}

/** Sizes, loads and draws one plate. Returns its cleanup. */
function mountPlate(frame: HTMLElement, canvas: HTMLCanvasElement, plate: Plate) {
  let stopFollowing: (() => void) | undefined;
  let unmounted = false;

  // A cell is a whole number of device pixels, and so is the crop, or the squares come out uneven.
  const fit = () => {
    const dpr = window.devicePixelRatio || 1;
    const scale = plate === PLATES.wings && frame.clientWidth >= 980 ? 2 : 1;
    const cell = Math.max(1, Math.round(scale * dpr)) / dpr;
    const spare = frame.getBoundingClientRect().width - plate.width * cell;
    frame.style.setProperty("--cell", `${cell}px`);
    canvas.style.marginInlineStart = `${Math.round((spare / 2) * dpr) / dpr}px`;
  };
  fit();
  const resize = new ResizeObserver(fit);
  resize.observe(frame);
  window.addEventListener("resize", fit); // Zoom changes the pixel ratio without always resizing the frame.

  let loaded = false;
  const startLoad = async () => {
    if (loaded) return;
    loaded = true;
    const surface = await loadSurface(plate, canvas);
    if (!surface || unmounted) return;
    drawOnCpu(surface);
    if (!plate.follows) return;
    whenIdle(() => !unmounted && draw(surface));
    stopFollowing = followPointer(frame, canvas, surface);
  };

  // Start immediately when already visible near the viewport instead of waiting for an observer tick.
  const nearby = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      nearby.disconnect();
      void startLoad();
    },
    { rootMargin: "600px" },
  );
  if (frame.offsetParent !== null && frame.getBoundingClientRect().top < window.innerHeight + 600) {
    void startLoad();
  } else {
    nearby.observe(frame);
  }

  return () => {
    unmounted = true;
    resize.disconnect();
    nearby.disconnect();
    window.removeEventListener("resize", fit);
    stopFollowing?.();
  };
}

/**
 * One of the Seraph plates, dithered live. It is mood, not information, so assistive tech skips it. A browser
 * that runs scripts reads noscript as plain text, so only one that does not will download the finished drawing.
 * The frame crops to its center and never resamples. It must sit on --canvas, or its shadow shows as a box.
 */
export function BayerPlate({ plate: id, className = "" }: { plate: PlateId; className?: string }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const plate: Plate = PLATES[id];

  useEffect(() => mountPlate(frameRef.current!, canvasRef.current!, plate), [plate]);

  return (
    <div
      ref={frameRef}
      className={`plate ${className}`}
      style={{ "--cells-x": plate.width, "--cells-y": plate.height } as CSSProperties}
      aria-hidden="true"
    >
      <noscript>
        <img src={plate.src.replace(".webp", "-preview.png")} alt="" />
      </noscript>
      <canvas ref={canvasRef} width={plate.width} height={plate.height} />
    </div>
  );
}

function bayerMask(step: number, density: number) {
  const size = step * 4;
  const cells = BAYER_4X4.map((threshold, i) =>
    (threshold + 0.5) / 16 < density ? `M${step * (i & 3)} ${step * (i >> 2)}h2v2h-2z` : "",
  ).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" shape-rendering="crispEdges"><path d="${cells}"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export const BAR_MASK = bayerMask(2, 0.58);
export const BAR_MASK_DENSE = bayerMask(2, 0.78);
export const BAR_MASK_SPARSE = bayerMask(2, 0.38);

/**
 * Static 2px Bayer 8x8 ordered-dither horizon band rendered via pre-baked inline CSS PNG
 * (`src/assets/horizon.png`, 800x90 scaled 2x with tapered outer alpha) so it paints on frame 0
 * with zero JavaScript and never flashes across routes.
 */
export function BayerHorizon() {
  return <div className="bayer-horizon" aria-hidden="true" />;
}
