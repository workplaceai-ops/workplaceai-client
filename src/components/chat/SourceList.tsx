import type { ChatSource } from "../../types";

function location(s: ChatSource): string {
  const pages =
    s.page_start == null ? "" : s.page_end != null && s.page_end !== s.page_start ? `pp. ${s.page_start}–${s.page_end}` : `p. ${s.page_start}`;
  const path = s.heading_path.join(" › ") || s.section_title;
  return [path, pages].filter(Boolean).join(" · ");
}

interface Props {
  sources: ChatSource[];
  cited: Set<number>;
  open: boolean;
  highlighted: number | null;
  onToggle: () => void;
}

export default function SourceList({ sources, cited, open, highlighted, onToggle }: Props) {
  if (sources.length === 0) return null;
  const used = sources.filter((s) => cited.has(s.n)).length;
  return (
    <div className="sources">
      <button type="button" className="sources-toggle" onClick={onToggle} aria-expanded={open}>
        {open ? "▾" : "▸"} Sources ({used > 0 ? `${used} cited of ${sources.length}` : sources.length})
      </button>
      {open && (
        <ol className="sources-list">
          {sources.map((s) => (
            <li key={s.chunk_id} className={`source ${highlighted === s.n ? "highlight" : ""} ${cited.has(s.n) ? "cited" : ""}`}>
              <div className="source-head">
                <span className="source-n">{s.n}</span>
                <strong>{s.doc_title}</strong>
                {cited.has(s.n) && <span className="tag tag-ok">cited</span>}
                <span className="muted small source-score" title="Similarity to the question">
                  {Math.round(s.score * 100)}% match
                </span>
              </div>
              <div className="muted small">{location(s)}</div>
              <p className="source-snippet">{s.snippet}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
