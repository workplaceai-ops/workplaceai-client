import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { api, errorMessage } from "../api";
import type { ArtifactKey, ArtifactMap } from "../types";
import FinalView from "./views/FinalView";
import ParserView from "./views/ParserView";
import AuditView from "./views/AuditView";
import DiscrepancyView from "./views/DiscrepancyView";
import OriginalView from "./views/OriginalView";
import JsonView from "./views/JsonView";
import ChunksView from "./views/ChunksView";
import ViewBoundary from "./ViewBoundary";

interface Tab {
  key: ArtifactKey;
  label: string;
  /** null = no rendered view, JSON only */
  render: ((data: unknown) => ReactNode) | null;
}

// `tab` ties each artifact key to the payload type its renderer receives.
function tab<K extends ArtifactKey>(key: K, label: string, render: ((data: ArtifactMap[K]) => ReactNode) | null): Tab {
  return { key, label, render: render ? (data) => render(data as ArtifactMap[K]) : null };
}

const TABS: Tab[] = [
  tab("final", "Final", (d) => <FinalView data={d} />),
  tab("discrepancy_report", "Discrepancies", (d) => <DiscrepancyView data={d} />),
  tab("structure_audit", "Structure audit (Qwen 2)", (d) => <AuditView data={d} />),
  tab("content_audit", "Content audit (Qwen 1)", (d) => <AuditView data={d} />),
  tab("parser_1", "Docling", (d) => <ParserView data={d} />),
  tab("parser_2", "Marker", (d) => <ParserView data={d} />),
  tab("parser_3", "PyMuPDF", (d) => <ParserView data={d} />),
  tab("chunks", "Chatbot chunks", (d) => <ChunksView data={d} />),
  tab("original_content", "Original content", (d) => <OriginalView data={d} />),
  tab("user_info", "Input info", null),
];

type Mode = "rendered" | "json";

interface Props {
  docId: string;
  artifacts: Record<ArtifactKey, boolean>;
  refreshKey: string;
}

export default function ArtifactViewer({ docId, artifacts, refreshKey }: Props) {
  const available = TABS.filter((t) => artifacts[t.key]);
  const [active, setActive] = useState<ArtifactKey | null>(null);
  const [mode, setMode] = useState<Mode>("rendered");
  // The payload is stored together with the tab it belongs to, so a view never receives another tab's data.
  const [loaded, setLoaded] = useState<{ key: ArtifactKey; data: unknown } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Default to the most useful artifact that exists; keep the user's choice once made.
  const current = available.find((t) => t.key === active) ?? available[0];
  const currentKey = current?.key;

  useEffect(() => {
    if (!currentKey) return undefined;
    let alive = true;
    setLoading(true);
    api
      .getArtifact(docId, currentKey)
      .then((d) => {
        if (alive) {
          setLoaded({ key: currentKey, data: d });
          setError("");
        }
      })
      .catch((e: unknown) => {
        if (alive) {
          setLoaded(null);
          setError(errorMessage(e));
        }
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [docId, currentKey, refreshKey]);

  if (!current) return <p className="muted">Results will appear here as each step finishes.</p>;

  const canRender = current.render !== null;
  const showJson = mode === "json" || !canRender;
  const data = loaded?.key === currentKey ? loaded.data : null; // null while this tab's data is loading

  return (
    <div>
      <div className="tabs" role="tablist">
        {available.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={t.key === currentKey}
            className={`tab ${t.key === currentKey ? "active" : ""}`}
            onClick={() => setActive(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {canRender && (
        <div className="segmented" role="group" aria-label="View mode">
          <button className={mode === "rendered" ? "on" : ""} onClick={() => setMode("rendered")}>
            Rendered
          </button>
          <button className={mode === "json" ? "on" : ""} onClick={() => setMode("json")}>
            JSON
          </button>
        </div>
      )}

      {error && <p className="error">{error}</p>}
      {loading && data === null && <p className="muted">Loading…</p>}
      {data !== null && (
        <ViewBoundary
          key={`${currentKey}-${mode}`}
          fallback={
            <div>
              <div className="banner warn">This view could not be displayed. The raw JSON is shown instead.</div>
              <JsonView data={data} filename={`${docId}_${currentKey}.json`} />
            </div>
          }
        >
          {showJson ? <JsonView data={data} filename={`${docId}_${currentKey}.json`} /> : current.render?.(data)}
        </ViewBoundary>
      )}
    </div>
  );
}
