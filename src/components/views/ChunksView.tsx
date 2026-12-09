import type { ChunksFile } from "../../types";
import { pageRange } from "./SectionList";

/** The chunks that were embedded and stored in Qdrant for the chatbot. */
export default function ChunksView({ data }: { data: ChunksFile }) {
  const lengths = data.chunks.map((c) => c.text.length);
  const average = lengths.length ? Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length) : 0;
  return (
    <div>
      <div className="facts">
        <span className="fact">
          <b>{data.chunk_count}</b> chunks
        </span>
        <span className="fact">
          avg <b>{average}</b> chars
        </span>
        <span className="fact">
          embedded with <b>{data.embedding_model}</b>
        </span>
      </div>
      <div className="sections">
        {data.chunks.map((c) => (
          <details key={c.chunk_id} className="section">
            <summary>
              <span className="section-title">
                #{c.chunk_index + 1} · {c.heading_path.join(" › ") || c.section_title || "(no heading)"}
              </span>
              <span className="muted small">
                {pageRange({ ...c, id: c.section_id, title: c.section_title, level: 1, content: c.text })} · {c.text.length} chars
              </span>
            </summary>
            <pre className="section-body">{c.text}</pre>
          </details>
        ))}
      </div>
    </div>
  );
}
