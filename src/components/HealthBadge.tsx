import { useEffect, useState } from "react";
import { api } from "../api";
import type { HealthResponse } from "../types";

type Tone = "ok" | "warn" | "bad";

export default function HealthBadge() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [apiDown, setApiDown] = useState(false);

  useEffect(() => {
    let alive = true;
    const check = () =>
      api
        .health()
        .then((h) => {
          if (alive) {
            setHealth(h);
            setApiDown(false);
          }
        })
        .catch(() => alive && setApiDown(true));
    check();
    const t = setInterval(check, 15000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  let tone: Tone = "warn";
  let label = "Checking…";
  let detail = "";
  if (apiDown) {
    tone = "bad";
    label = "API offline";
    detail = "The backend is not reachable.";
  } else if (health) {
    const missing = Object.values(health.ollama.models)
      .filter((m) => !m.installed)
      .map((m) => m.model);
    if (!health.ollama.available) {
      label = "Ollama offline";
      detail = "Parsers still run, but the Qwen audits and LLM reconciliation need Ollama; the final file will be a fallback.";
    } else if (missing.length) {
      label = "Model missing";
      detail = `Not pulled: ${[...new Set(missing)].join(", ")}. Run: ollama pull <model>`;
    } else {
      tone = "ok";
      label = "Ready";
      detail = "API and Ollama models are available.";
    }
  }

  return (
    <span className={`health health-${tone}`} title={detail}>
      <i /> {label}
    </span>
  );
}
