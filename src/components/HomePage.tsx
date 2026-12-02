import { useCallback, useEffect, useState } from "react";
import { api, errorMessage, isActive } from "../api";
import type { JobStatus } from "../types";
import UploadForm from "./UploadForm";
import DocumentList from "./DocumentList";

export default function HomePage() {
  const [docs, setDocs] = useState<JobStatus[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api
      .listDocuments()
      .then((d) => {
        setDocs(d);
        setError("");
      })
      .catch((e: unknown) => setError(errorMessage(e)));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Poll while anything is still processing.
  const anyActive = docs?.some((d) => isActive(d.status)) ?? false;
  useEffect(() => {
    if (!anyActive) return undefined;
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [anyActive, load]);

  return (
    <div className="home-grid">
      <section className="card">
        <h2>Process a document</h2>
        <p className="muted">
          Upload a PDF, Word, text or markdown file. Three independent parsers (Docling, Marker, PyMuPDF) extract it, two
          Qwen auditors check them against the original, and a reconciler produces the final structured JSON.
        </p>
        <UploadForm onUploaded={load} />
      </section>
      <section className="card">
        <h2>Documents</h2>
        {error && <p className="error">{error}</p>}
        <DocumentList docs={docs} />
      </section>
    </div>
  );
}
