import type { JobState, StepState } from "../types";

type Status = JobState | StepState;
type Tone = "neutral" | "info" | "ok" | "warn" | "bad";

const LABELS: Record<Status, string> = {
  pending: "Queued",
  running: "Processing",
  completed: "Completed",
  completed_with_warnings: "Completed with warnings",
  failed: "Failed",
  skipped: "Skipped",
};

const TONES: Record<Status, Tone> = {
  pending: "neutral",
  running: "info",
  completed: "ok",
  completed_with_warnings: "warn",
  failed: "bad",
  skipped: "neutral",
};

export default function StatusPill({ status }: { status: Status }) {
  return <span className={`pill pill-${TONES[status] ?? "neutral"}`}>{LABELS[status] ?? status}</span>;
}
