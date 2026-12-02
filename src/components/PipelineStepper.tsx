import type { StepState, StepStatus } from "../types";

// Mirrors the pipeline flowchart: input -> extraction -> audits -> comparison -> reconciliation.
const STAGES: { title: string; keys: string[] }[] = [
  { title: "1 · Input", keys: ["input_preparation"] },
  { title: "2 · Extraction", keys: ["parser_1", "parser_2", "parser_3", "original_content"] },
  { title: "3 · Audit", keys: ["structure_audit", "content_audit"] },
  { title: "4 · Compare", keys: ["discrepancy_comparison"] },
  { title: "5 · Reconcile", keys: ["final_reconciliation"] },
];

const ICON: Record<StepState, string> = { pending: "○", running: "◐", completed: "✓", failed: "✕", skipped: "–" };

function duration(step: StepStatus): string {
  if (!step.started_at || !step.finished_at) return "";
  const s = Math.max(0, (new Date(step.finished_at).getTime() - new Date(step.started_at).getTime()) / 1000);
  return s < 60 ? `${s.toFixed(0)}s` : `${Math.floor(s / 60)}m ${Math.round(s % 60)}s`;
}

export default function PipelineStepper({ steps }: { steps: StepStatus[] }) {
  const byKey = new Map(steps.map((s) => [s.key, s]));
  return (
    <div className="stepper" role="list">
      {STAGES.map((stage) => (
        <div className="stage" key={stage.title} role="listitem">
          <h4>{stage.title}</h4>
          {stage.keys.map((k) => {
            const s = byKey.get(k);
            if (!s) return null;
            return (
              <div key={k} className={`step step-${s.status}`} title={s.error || s.message || ""}>
                <span className={`step-icon ${s.status === "running" ? "spin" : ""}`} aria-label={s.status}>
                  {ICON[s.status]}
                </span>
                <div className="step-body">
                  <strong>{s.label}</strong>
                  <span className="muted small">
                    {s.engine}
                    {duration(s) && ` · ${duration(s)}`}
                    {s.attempts > 1 && ` · ${s.attempts} attempts`}
                  </span>
                  {s.fallback_used && <span className="tag tag-warn">fallback used</span>}
                  {s.error && <span className="step-error">{s.error}</span>}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
