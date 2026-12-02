import type { OriginalContent } from "../../types";

export default function OriginalView({ data }: { data: OriginalContent }) {
  const messages = [...data.notes, ...data.warnings];
  return (
    <div>
      <div className="facts">
        <span className="fact">
          <b>{data.page_count}</b> {data.page_basis === "pseudo" ? "pseudo-pages" : "pages"}
        </span>
        <span className="fact">
          <b>{data.word_count.toLocaleString()}</b> words
        </span>
        <span className="fact">
          <b>{data.file_type.toUpperCase()}</b>
        </span>
      </div>
      {messages.length > 0 && (
        <div className="banner warn">
          <ul>
            {messages.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="sections">
        {data.pages.map((p) => (
          <details key={p.page} className="section">
            <summary>
              <span className="section-title">Page {p.page}</span>
              <span className="muted small">{p.char_count.toLocaleString()} chars</span>
            </summary>
            {p.text.trim() ? <pre className="section-body">{p.text}</pre> : <p className="muted small">(no text)</p>}
          </details>
        ))}
      </div>
    </div>
  );
}
