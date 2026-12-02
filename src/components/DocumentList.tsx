import { Link } from "react-router-dom";
import type { JobStatus } from "../types";
import StatusPill from "./StatusPill";

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export default function DocumentList({ docs }: { docs: JobStatus[] | null }) {
  if (docs === null) return <p className="muted">Loading…</p>;
  if (docs.length === 0) return <p className="muted">No documents yet. Upload one to get started.</p>;
  return (
    <ul className="doclist">
      {docs.map((d) => {
        const done = d.steps.filter((s) => s.status === "completed" || s.status === "failed" || s.status === "skipped").length;
        return (
          <li key={d.doc_id}>
            <Link to={`/documents/${d.doc_id}`}>
              <div className="doclist-main">
                <strong>{d.title || d.original_filename}</strong>
                <span className="muted">
                  {d.document_type} · {formatDate(d.created_at)}
                </span>
              </div>
              <div className="doclist-side">
                <StatusPill status={d.status} />
                {(d.status === "running" || d.status === "pending") && (
                  <span className="muted small">
                    {done}/{d.steps.length} steps
                  </span>
                )}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
