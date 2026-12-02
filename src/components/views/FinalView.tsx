import type { FinalDocument } from "../../types";
import SectionList from "./SectionList";

export default function FinalView({ data }: { data: FinalDocument }) {
  const fallback = data.reconciliation_method === "fallback";
  const coverage = data.stats?.coverage;
  return (
    <div>
      <h3 className="view-title">{data.document_title || "(untitled document)"}</h3>
      <div className="facts">
        <span className="fact">
          <b>{data.document_type || "—"}</b> type
        </span>
        <span className="fact">
          <b>{data.sections.length}</b> sections
        </span>
        <span className="fact">
          <b>{data.confidence != null ? `${Math.round(data.confidence * 100)}%` : "—"}</b> confidence
        </span>
        {coverage != null && (
          <span className="fact">
            <b>{Math.round(coverage * 100)}%</b> text coverage
          </span>
        )}
        <span className={`tag ${fallback ? "tag-warn" : "tag-ok"}`}>{fallback ? "fallback" : "LLM reconciled"}</span>
      </div>

      {fallback && (
        <div className="banner warn">
          <strong>Fallback result.</strong> The reconciler could not run, so <code>{data.base_parser}</code> was used
          unchanged. Reason: {data.fallback_reason}
        </div>
      )}

      {data.reconciliation_notes.length > 0 && (
        <details className="notes" open={!fallback}>
          <summary>Reconciliation notes ({data.reconciliation_notes.length})</summary>
          <ul>
            {data.reconciliation_notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </details>
      )}

      <SectionList sections={data.sections} />
    </div>
  );
}
