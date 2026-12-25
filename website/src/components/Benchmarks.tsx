import { useState } from "react";
import { BayerDivider, bayerThreshold } from "./BayerPageGraphics";
import groups from "../data/detectrl.json";
import "../styles/benchmarks.css";

// Match the extension's 58% Bayer fill. Clip the bar without stretching its cells.
const dots = Array.from({ length: 16 }, (_, index) => {
  const x = index % 4;
  const y = Math.floor(index / 4);
  return bayerThreshold(x, y) < 0.58 ? `M${2 * x} ${2 * y}h2v2h-2z` : "";
}).join("");
const tile = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><path d="${dots}"/></svg>`)}")`;

const detectors = [
  ["webgpu", "app-mark.svg", "Turing Eyes", "INT4 · WebGPU", "Microck/turing-eyes-int4"],
  ["full-llama", "pangram.webp", "Open Pangram", "EditLens Llama 3.2 3B · NF4", "pangram/editlens_Llama-3.2-3B"],
  ["full-editlens", "pangram.webp", "Open Pangram", "EditLens RoBERTa-large", "pangram/editlens_roberta-large"],
  ["full-hc3", "hello-simpleai.webp", "HC3", "RoBERTa", "Hello-SimpleAI/chatgpt-detector-roberta"],
  ["full-openai", "openai.webp", "OpenAI", "GPT-2 detector", "openai-community/roberta-base-openai-detector"],
] as const;

export function Benchmarks({ detailed = false }: { detailed?: boolean }) {
  const [group, select] = useState(groups[0]);
  const Heading = detailed ? "h1" : "h2";
  return (
    <section className="bench container" aria-labelledby="bench-title">
      <div className="bench-head">
        <Heading id="bench-title" className="section-title">{detailed ? "DetectRL benchmarks" : "DetectRL results"}</Heading>
        {!detailed && <a href="/benchmarks/">View benchmarks ↗</a>}
      </div>
      <p>Recall shows how much AI writing each detector caught while flagging at most 5% of human writing.</p>
      {detailed && <div className="bench-filters" role="group" aria-label="Test group">
        {groups.map(item => <button key={item.name} aria-pressed={item === group} onClick={() => select(item)}>{item.name}</button>)}
      </div>}
      <table>
        <caption aria-live="polite">{group.name} · {group.n.toLocaleString("en-US")} labeled examples</caption>
        <thead><tr><th scope="col">Detector</th><th scope="col">AUROC</th><th scope="col">Recall</th></tr></thead>
        <tbody>{detectors.map(([id, logo, name, model, url]) =>
          <tr key={id}>
            <th scope="row"><a href={`https://huggingface.co/${url}`}>
              <img src={`/brand/${logo}`} width="28" height="28" alt="" />
              <span>{name}<small>{model}</small></span>
            </a></th>
            {group.metrics[id].map((score, i) => <td key={i}>
              <div className="bench-reading">
                <span className="bench-track" aria-hidden="true"><i style={{ clipPath: `inset(0 ${100 - score}% 0 0)`, maskImage: tile }} /></span>
                {score.toFixed(2)}%
              </div>
            </td>)}
          </tr>)}</tbody>
      </table>
      <p className="bench-note">AUROC measures how often AI writing scores higher than human writing. Each detector’s recall threshold was set on the examples shown. The Open Pangram rows test its public checkpoints, not its commercial product. <a href="/vs/pangram/" className="inline-doc-link">Compare Turing Eyes with Pangram and GPTZero</a>.</p>
      {detailed && <>
        <BayerDivider />
        <div className="bench-method">
          <section><h2>Default settings</h2>
            <p>Turing Eyes 0.2.6 flagged 15,208 of 16,138 AI examples and 799 of 16,066 human examples by default. The table combines AI and Assisted scores.</p>
          </section>
          <section><h2>Repeated texts</h2>
            <p>The 16 <a href="https://github.com/NLP2CT/DetectRL">DetectRL</a> splits reuse some of the 21,843 distinct texts. All 32,204 labels count, including conflicting labels for 33 texts.</p>
          </section>
          <section><h2>Individual posts</h2>
            <p>Short or edited posts are harder to classify. Testing focused on English. A score alone cannot prove who wrote a post.</p>
            <a href="https://huggingface.co/Microck/turing-eyes-int4#detection-results">Read the model card ↗</a>
          </section>
        </div>
      </>}
    </section>
  );
}
