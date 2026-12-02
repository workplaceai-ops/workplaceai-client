import type { ArtifactKey, ArtifactMap, DocumentDetailData, HealthResponse, JobState, JobStatus, UploadInput } from "./types";

const BASE: string = import.meta.env.VITE_API_URL || "";

export const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));

async function request(path: string, options?: RequestInit): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, options);
  } catch {
    throw new Error("Cannot reach the API. Is the backend running?");
  }
  if (!res.ok) {
    let detail = `${res.status} ${res.statusText}`;
    try {
      const body: { detail?: unknown } = await res.json();
      if (typeof body.detail === "string") detail = body.detail;
      else if (body.detail) detail = JSON.stringify(body.detail);
    } catch {
      /* body was not JSON */
    }
    throw new Error(detail);
  }
  return res;
}

async function json<T>(path: string, options?: RequestInit): Promise<T> {
  return (await request(path, options)).json() as Promise<T>;
}

const doc = (id: string) => `/api/v1/documents/${encodeURIComponent(id)}`;

export const api = {
  health: () => json<HealthResponse>("/api/health"),
  listDocuments: () => json<JobStatus[]>("/api/v1/documents"),
  getDocument: (id: string) => json<DocumentDetailData>(doc(id)),
  getArtifact: <K extends ArtifactKey>(id: string, key: K) => json<ArtifactMap[K]>(`${doc(id)}/artifacts/${key}`),
  upload: ({ file, documentType, title, description, notes }: UploadInput) => {
    const form = new FormData();
    form.append("file", file);
    form.append("document_type", documentType);
    if (title) form.append("title", title);
    if (description) form.append("description", description);
    if (notes) form.append("notes", notes);
    return json<JobStatus>("/api/v1/documents", { method: "POST", body: form });
  },
  reprocess: (id: string) => json<JobStatus>(`${doc(id)}/reprocess`, { method: "POST" }),
  remove: async (id: string): Promise<void> => {
    await request(doc(id), { method: "DELETE" });
  },
  originalUrl: (id: string) => `${BASE}${doc(id)}/original`,
};

export const isActive = (status: JobState): boolean => status === "pending" || status === "running";
