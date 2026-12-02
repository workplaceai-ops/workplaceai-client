import type { ReactNode } from "react";
import type { DiscrepancyReport } from "../../types";
import { ScoreBar, SeverityTag } from "./AuditView";

interface GroupProps<T> {
  title: string;
  hint: string;
  items: T[];
  render: (item: T, index: number) => ReactNode;
}

function IssueGroup<T>({ title, hint, items, render }: GroupProps<T>) {
  return (
    <details className="notes" open={items.length > 0 && items.length <= 6}>
      <summary>
        {title} ({items.length})
      </summary>
      <p className="muted small">{hint}</p>
      {items.length === 0 ? <p className="muted small">None.</p> : <ul className="issues">{items.map(render)}</ul>}
    </details>
  );
}

export default function DiscrepancyView({ data }: { data: DiscrepancyReport }) {
  const comparison = data.parser_comparison;
  const rec = data.recommended;
  const missing = (Object.entries(data.audits_available) as [string, boolean][]).filter(([, ok]) => !ok).map(([k]) => k);

  return (
    <div>
      {missing.length > 0 && (
        <div className="banner warn">The {missing.join(" and ")} audit was unavailable, so this comparison is partial.</div>
      )}

      {data.ranking.length === 0 && (
        <p className="muted">No parser scores are available because neither audit could be completed.</p>
      )}

      <table className="table">
        <thead>
          <tr>
            <th>Rank</th>
            <th>Parser</th>
            <th>Structure</th>
            <th>Content</th>
            <th>Average</th>
            <th>Issues (S / C)</th>
            <th>High severity</th>
          </tr>
        </thead>
        <tbody>
          {data.ranking.map((n, i) => {
            const c = comparison[n];
            return (
              <tr key={n}>
                <td>{i + 1}</td>
                <td>
                  <b>{n.replace("_", " ")}</b>
                  {rec.overall === n && <span className="tag tag-ok">best</span>}
                </td>
                <td>
                  <ScoreBar score={c.structure_score} />
                </td>
                <td>
                  <ScoreBar score={c.content_score} />
                </td>
                <td>
                  <ScoreBar score={c.average_score} />
                </td>
                <td>
                  {c.structure_issue_count} / {c.content_issue_count}
                </td>
                <td>{c.high_severity_count}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <p className="muted">
        Recommended by structure auditor (Qwen 2): <b>{rec.structure || "—"}</b> · by content auditor (Qwen 1):{" "}
        <b>{rec.content || "—"}</b>
      </p>

      {data.conflicts.length > 0 && (
        <div className="banner warn">
          <strong>Conflicts</strong>
          <ul>
            {data.conflicts.map((c, i) => (
              <li key={i}>{c.detail}</li>
            ))}
          </ul>
        </div>
      )}

      <IssueGroup
        title="Consensus issues"
        hint="Both auditors flagged the same problem, so it is very likely real."
        items={data.consensus_issues}
        render={(x, i) => (
          <li key={i}>
            <SeverityTag severity={x.severity} /> <b>{x.parser.replace("_", " ")}</b> · {x.section_ref || "General"}
            <div>{x.structure_issue.description}</div>
            <div>{x.content_issue.description}</div>
          </li>
        )}
      />
      <IssueGroup
        title="Structure auditor only"
        hint="Raised by the structure auditor and not matched by the content auditor."
        items={data.structure_only_issues}
        render={(x, i) => (
          <li key={i}>
            <SeverityTag severity={x.severity} /> <b>{x.parser.replace("_", " ")}</b> · {x.section_ref || "General"}
            <div>{x.description}</div>
          </li>
        )}
      />
      <IssueGroup
        title="Content auditor only"
        hint="Raised by the content auditor and not matched by the structure auditor."
        items={data.content_only_issues}
        render={(x, i) => (
          <li key={i}>
            <SeverityTag severity={x.severity} /> <b>{x.parser.replace("_", " ")}</b> · {x.section_ref || "General"}
            <div>{x.description}</div>
          </li>
        )}
      />
    </div>
  );
}
