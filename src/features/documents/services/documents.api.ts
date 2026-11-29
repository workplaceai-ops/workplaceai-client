
import type { DocumentParseResponse } from "../types/document.types";

const API_URL = import.meta.env.VITE_API_URL || "";

export async function uploadDocument(
  file: File,
  accessToken?: string
): Promise<DocumentParseResponse> {

  const formData = new FormData();
  formData.append("file", file);

  const headers: HeadersInit = {};

  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }

  const response = await fetch(
    `${API_URL}/api/v1/documents/upload`,
    {
      method: "POST",
      headers,
      body: formData,
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      errorText || `Upload failed: ${response.status}`
    );
  }

  return response.json() as Promise<DocumentParseResponse>;
}

// This handles communication with your Python backend.