import type { Section } from "../../types";

export function pageRange(s: Section): string {
  if (s.page_start == null) return "";
  return s.page_end != null && s.page_end !== s.page_start ? `pp. ${s.page_start}–${s.page_end}` : `p. ${s.page_start}`;
}

export default function SectionList({ sections }: { sections: Section[] }) {
  if (!sections.length) return <p className="muted">No sections.</p>;
  return (
    <div className="sections">
      {sections.map((s, i) => (
        <details key={`${s.id}-${i}`} className="section" style={{ marginLeft: `${(s.level - 1) * 18}px` }}>
          <summary>
            <span className="section-title">{s.title || <em>(untitled)</em>}</span>
            <span className="muted small">
              L{s.level}
              {pageRange(s) && ` · ${pageRange(s)}`} · {s.content.length.toLocaleString()} chars
            </span>
          </summary>
          {s.content ? <pre className="section-body">{s.content}</pre> : <p className="muted small">(no body text)</p>}
        </details>
      ))}
    </div>
  );
}
