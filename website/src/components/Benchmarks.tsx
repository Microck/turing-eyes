import { useState } from "react";
import groups from "../data/detectrl.json";
import "../styles/benchmarks.css";

const detectors = [
  ["webgpu", "Turing Eyes", "INT4 · WebGPU", "Microck/turing-eyes-int4"],
  ["full-llama", "Open Pangram", "EditLens Llama 3.2 3B · NF4", "pangram/editlens_Llama-3.2-3B"],
  ["full-editlens", "Open Pangram", "EditLens RoBERTa-large", "pangram/editlens_roberta-large"],
  ["full-hc3", "HC3", "RoBERTa", "Hello-SimpleAI/chatgpt-detector-roberta"],
  ["full-openai", "OpenAI", "GPT-2 detector", "openai-community/roberta-base-openai-detector"],
] as const;

export function Benchmarks({ detailed = false }: { detailed?: boolean }) {
  const [group, select] = useState(groups[0]);
  const Heading = detailed ? "h1" : "h2";
  return (
    <section className="bench container" aria-labelledby="bench-title">
      <div className="bench-head">
        <Heading id="bench-title" className="section-title">{detailed ? "DetectRL benchmarks" : "How the detectors compare"}</Heading>
        {!detailed && <a href="/benchmarks/">Explore all results ↗</a>}
      </div>
      <p>Five detectors scored the same texts across 16 DetectRL test splits. Recall shows how much generated writing each caught while flagging at most 5% of human writing.</p>
      {detailed && <div className="bench-filters" role="group" aria-label="Test group">
        {groups.map(item => <button key={item.name} aria-pressed={item === group} onClick={() => select(item)}>{item.name}</button>)}
      </div>}
      <table>
        <caption aria-live="polite">{group.name} · {group.n.toLocaleString("en-US")} labeled examples</caption>
        <thead><tr><th scope="col">Detector</th><th scope="col">AUROC</th><th scope="col">Recall</th></tr></thead>
        <tbody>{detectors.map(([id, name, model, url]) =>
          <tr key={id}>
            <th scope="row"><a href={`https://huggingface.co/${url}`}>{name}<small>{model}</small></a></th>
            {group.metrics[id].map((score, i) => <td key={i}>
              <div className="bench-reading">
                <span className="bench-track" aria-hidden="true"><i style={{transform: `scaleX(${score / 100})`}} /></span>
                {score.toFixed(2)}%
              </div>
            </td>)}
          </tr>)}</tbody>
      </table>
      <p className="bench-note">AUROC measures how often a generated text scores higher than a human one. Thresholds for recall were set on the same examples. Open Pangram refers to the two public checkpoints linked above.</p>
      {detailed && <div className="bench-method">
        <section><h2>What counted as a flag?</h2>
          <p>At its default settings, Turing Eyes 0.2.6 labeled 15,208 of 16,138 generated examples and 799 of 16,066 human examples as AI or Assisted. The table uses the combined AI and Assisted score so each detector can be compared at the same false positive limit.</p>
        </section>
        <section><h2>Why are there repeated examples?</h2>
          <p>The <a href="https://github.com/NLP2CT/DetectRL">DetectRL dataset</a> reuses texts across splits. Each detector scored 21,843 distinct texts once. The results keep all 32,204 labels, including conflicting labels for 33 texts.</p>
        </section>
        <section><h2>What about a single post?</h2>
          <p>Short posts and edited text are harder to classify. Turing Eyes has been tested most extensively in English. A score alone cannot prove who wrote a post.</p>
          <a href="https://huggingface.co/Microck/turing-eyes-int4#detection-results">Read the model card ↗</a>
        </section>
      </div>}
    </section>
  );
}
