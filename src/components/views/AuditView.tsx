import type { AuditReport, Severity } from "../../types";

export function SeverityTag({ severity }: { severity: Severity }) {
  const tone = severity === "high" ? "bad" : severity === "low" ? "neutral" : "warn";
  return <span className={`tag tag-${tone}`}>{severity}</span>;
}

export function ScoreBar({ score }: { score: number | null }) {
  if (score == null) return <span className="muted small">not scored</span>;
  const tone = score >= 80 ? "ok" : score >= 50 ? "warn" : "bad";
  return (
    <span className="scorebar" title={`${score}/100`}>
      <span className="scorebar-track">
        <span className={`scorebar-fill fill-${tone}`} style={{ width: `${score}%` }} />
      </span>
      <b>{Math.round(score)}</b>
    </span>
  );
}

export default function AuditView({ data }: { data: AuditReport }) {
  const names = Object.keys(data.parsers);
  return (
    <div>
      {data.error && (
        <div className="banner bad">
          <strong>This audit was unavailable.</strong> {data.error}
        </div>
      )}
      {data.summary && <p>{data.summary}</p>}
      {data.recommended_parser && (
        <p className="muted">
          Recommended parser: <b>{data.recommended_parser}</b>
        </p>
      )}
      <div className="audit-grid">
        {names.map((n) => {
          const p = data.parsers[n];
          return (
            <div key={n} className="audit-card">
              <div className="audit-head">
                <strong>{n.replace("_", " ")}</strong>
                <ScoreBar score={p.score} />
              </div>
              {p.issues.length === 0 ? (
                <p className="muted small">No issues reported.</p>
              ) : (
                <ul className="issues">
                  {p.issues.map((i, k) => (
                    <li key={k}>
                      <div>
                        <SeverityTag severity={i.severity} /> <b>{i.section_ref || "General"}</b>
                      </div>
                      <div>{i.description}</div>
                      {i.suggested_fix && <div className="muted small">Fix: {i.suggested_fix}</div>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
