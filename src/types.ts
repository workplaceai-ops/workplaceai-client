// Mirrors the JSON written by the API (api/app/modules/document_processing/models/processing_models.py).

export type StepState = "pending" | "running" | "completed" | "failed" | "skipped";
export type JobState = "pending" | "running" | "completed" | "completed_with_warnings" | "failed";
export type Severity = "low" | "medium" | "high";

export interface StepStatus {
  key: string;
  label: string;
  kind: "llm" | "python";
  engine: string;
  status: StepState;
  attempts: number;
  started_at: string | null;
  finished_at: string | null;
  error: string | null;
  fallback_used: boolean;
  message: string | null;
}

export interface JobStatus {
  doc_id: string;
  status: JobState;
  document_type: string;
  title: string | null;
  original_filename: string;
  created_at: string;
  updated_at: string;
  steps: StepStatus[];
  warnings: string[];
  error: string | null;
}

export type ArtifactKey =
  | "user_info"
  | "parser_1"
  | "parser_2"
  | "parser_3"
  | "original_content"
  | "structure_audit"
  | "content_audit"
  | "discrepancy_report"
  | "final";

export interface DocumentDetailData extends JobStatus {
  artifacts: Record<ArtifactKey, boolean>;
}

export interface UserInfoData {
  document_type: string;
  title: string | null;
  description: string | null;
  notes: string | null;
}

export interface Section {
  id: string;
  title: string;
  level: number;
  content: string;
  page_start: number | null;
  page_end: number | null;
}

export interface ParsedDocument {
  parser: string;
  document_title: string;
  document_type: string;
  metadata: { parse_method?: string; model?: string; [key: string]: unknown };
  sections: Section[];
  warnings: string[];
}

export interface OriginalContent {
  doc_id: string;
  file_name: string;
  file_type: string;
  sha256: string;
  page_count: number;
  page_basis: "native" | "pseudo";
  char_count: number;
  word_count: number;
  pages: { page: number; text: string; char_count: number }[];
  notes: string[];
  warnings: string[];
  extracted_at: string;
}

export interface AuditIssue {
  id: string;
  section_ref: string;
  severity: Severity;
  description: string;
  suggested_fix: string;
}

export interface ParserAudit {
  score: number | null;
  issues: AuditIssue[];
}

export interface AuditReport {
  audit_type: string;
  parsers: Record<string, ParserAudit>;
  recommended_parser: string | null;
  summary: string;
  error: string | null;
}

export interface ParserComparisonRow {
  structure_score: number | null;
  content_score: number | null;
  average_score: number | null;
  score_gap: number | null;
  structure_issue_count: number;
  content_issue_count: number;
  high_severity_count: number;
  consensus_issue_count: number;
}

export type TaggedIssue = AuditIssue & { parser: string };

export interface ConsensusIssue {
  parser: string;
  section_ref: string;
  severity: Severity;
  structure_issue: AuditIssue;
  content_issue: AuditIssue;
}

export interface DiscrepancyReport {
  generated_at: string;
  audits_available: { structure: boolean; content: boolean };
  parser_comparison: Record<string, ParserComparisonRow>;
  ranking: string[];
  recommended: { structure: string | null; content: string | null; overall: string | null };
  recommendation_conflict: boolean;
  conflicts: { type: string; parser: string | null; detail: string }[];
  consensus_issues: ConsensusIssue[];
  structure_only_issues: TaggedIssue[];
  content_only_issues: TaggedIssue[];
  summary: {
    parsers_compared: number;
    consensus_issues: number;
    structure_only_issues: number;
    content_only_issues: number;
    conflicts: number;
    note: string | null;
  };
}

export interface FinalDocument {
  document_title: string;
  document_type: string;
  metadata: Record<string, unknown>;
  sections: Section[];
  reconciliation_notes: string[];
  confidence: number | null;
  reconciliation_method: "llm" | "fallback";
  base_parser: string | null;
  fallback_reason: string | null;
  stats: { coverage?: number | null; section_count?: number; prompt_truncated?: boolean };
  generated_at: string;
}

/** Which payload type each artifact key returns. */
export interface ArtifactMap {
  user_info: UserInfoData;
  parser_1: ParsedDocument;
  parser_2: ParsedDocument;
  parser_3: ParsedDocument;
  original_content: OriginalContent;
  structure_audit: AuditReport;
  content_audit: AuditReport;
  discrepancy_report: DiscrepancyReport;
  final: FinalDocument;
}

export interface HealthResponse {
  api: string;
  ollama: {
    available: boolean;
    url: string;
    models: Record<string, { model: string; installed: boolean }>;
  };
}

export interface UploadInput {
  file: File;
  documentType: string;
  title?: string;
  description?: string;
  notes?: string;
}
