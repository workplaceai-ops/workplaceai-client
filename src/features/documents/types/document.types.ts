
export interface DocumentParseResponse {
  document_id: string;
  filename: string;
  status: string;
  content: string;
  structured_data: Record<string, unknown>;
}

export interface DocumentUploadProps {
  userRole: string;
  accessToken?: string;
}

export type DocumentTab = "preview" | "json";
