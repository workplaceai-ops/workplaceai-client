import type {
  ArtifactKey,
  ArtifactMap,
  ChatDocument,
  ChatEvent,
  ChatRequestBody,
  DocumentDetailData,
  HealthResponse,
  JobState,
  JobStatus,
  UploadInput,
} from "./types";

const BASE: string = import.meta.env.VITE_API_URL || "";

export const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** A readable message from an error response (FastAPI sends `detail` as text or a list of problems). */
async function errorDetail(res: Response): Promise<string> {
  let detail = `${res.status} ${res.statusText}`;
  try {
    const body: { detail?: unknown } = await res.json();
    if (typeof body.detail === "string") detail = body.detail;
    else if (Array.isArray(body.detail)) {
      detail = body.detail.map((d: { msg?: string }) => d.msg ?? JSON.stringify(d)).join("; ");
    } else if (body.detail) detail = JSON.stringify(body.detail);
  } catch {
    /* body was not JSON */
  }
  return detail;
}

async function request(path: string, options?: RequestInit): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, options);
  } catch {
    throw new Error("Cannot reach the API. Is the backend running?");
  }
  if (!res.ok) throw new Error(await errorDetail(res));
  return res;
}

/** Ask the chatbot a question. Yields the server's events (sources, token..., done | error) as they arrive. */
export async function* streamChat(body: ChatRequestBody, signal?: AbortSignal): AsyncGenerator<ChatEvent> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/api/v1/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new Error("Cannot reach the API. Is the backend running?");
  }
  if (!res.ok || !res.body) throw new Error(await errorDetail(res));

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newline: number;
    while ((newline = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line) yield JSON.parse(line) as ChatEvent;
    }
  }
  const rest = buffer.trim();
  if (rest) yield JSON.parse(rest) as ChatEvent;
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
  publish: (id: string) => json<JobStatus>(`${doc(id)}/index`, { method: "POST" }),
  unpublish: async (id: string): Promise<void> => {
    await request(`${doc(id)}/index`, { method: "DELETE" });
  },
  chatDocuments: () => json<ChatDocument[]>("/api/v1/chat/documents"),
  originalUrl: (id: string) => `${BASE}${doc(id)}/original`,
};

export const isActive = (status: JobState): boolean => status === "pending" || status === "running";
