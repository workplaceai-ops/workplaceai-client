import type { ParsedDocument } from "../../types";
import SectionList from "./SectionList";

export default function ParserView({ data }: { data: ParsedDocument }) {
  return (
    <div>
      <h3 className="view-title">{data.document_title || "(untitled)"}</h3>
      <div className="facts">
        <span className="fact">
          <b>{data.sections.length}</b> sections
        </span>
        {data.metadata.parse_method && (
          <span className="fact">
            method <b>{data.metadata.parse_method}</b>
          </span>
        )}
        {data.metadata.model && (
          <span className="fact">
            model <b>{data.metadata.model}</b>
          </span>
        )}
      </div>
      {data.warnings.length > 0 && (
        <div className="banner warn">
          <ul>
            {data.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}
      <SectionList sections={data.sections} />
    </div>
  );
}
