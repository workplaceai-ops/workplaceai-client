import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, errorMessage, isActive } from "../api";
import type { DocumentDetailData } from "../types";
import PipelineStepper from "./PipelineStepper";
import StatusPill from "./StatusPill";
import ArtifactViewer from "./ArtifactViewer";
import ChatPublishCard from "./ChatPublishCard";
import { formatDate } from "./DocumentList";

export default function DocumentDetail() {
  const { docId = "" } = useParams<{ docId: string }>();
  const navigate = useNavigate();
  const [doc, setDoc] = useState<DocumentDetailData | null>(null);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [acting, setActing] = useState(false);

  const load = useCallback(() => {
    api
      .getDocument(docId)
      .then((d) => {
        setDoc(d);
        setError("");
      })
      .catch((e: unknown) => {
        const msg = errorMessage(e);
        if (/not found/i.test(msg)) setNotFound(true);
        else setError(msg);
      });
  }, [docId]);

  useEffect(() => {
    setDoc(null);
    setNotFound(false);
    load();
  }, [load]);

  const active = doc ? isActive(doc.status) : false;
  const indexing = doc?.chat.state === "indexing";
  useEffect(() => {
    if (!active && !indexing) return undefined;
    const t = setInterval(load, 2000);
    return () => clearInterval(t);
  }, [active, indexing, load]);

  async function reprocess() {
    setActing(true);
    try {
      await api.reprocess(docId);
      load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setActing(false);
    }
  }

  async function remove() {
    if (!window.confirm("Delete this document and all of its generated files?")) return;
    setActing(true);
    try {
      await api.remove(docId);
      navigate("/");
    } catch (e) {
      setError(errorMessage(e));
      setActing(false);
    }
  }

  if (notFound)
    return (
      <p className="muted">
        This document does not exist. <Link to="/">Back to documents</Link>
      </p>
    );
  if (!doc) return <p className={error ? "error" : "muted"}>{error || "Loading…"}</p>;

  return (
    <div className="detail">
      <Link to="/" className="back">
        ← All documents
      </Link>
      <div className="detail-head">
        <div>
          <h1>{doc.title || doc.original_filename}</h1>
          <p className="muted">
            {doc.document_type} · {doc.original_filename} · uploaded {formatDate(doc.created_at)}
          </p>
        </div>
        <div className="detail-actions">
          <StatusPill status={doc.status} />
          <a className="btn" href={api.originalUrl(docId)}>
            Original
          </a>
          <button className="btn" onClick={reprocess} disabled={acting || active}>
            Reprocess
          </button>
          <button className="btn danger" onClick={remove} disabled={acting || active}>
            Delete
          </button>
        </div>
      </div>

      {error && <p className="error">{error}</p>}
      {doc.error && (
        <div className="banner bad">
          <strong>Processing failed.</strong> {doc.error}
        </div>
      )}
      {doc.warnings.length > 0 && (
        <div className="banner warn">
          <strong>Warnings</strong>
          <ul>
            {doc.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <section className="card">
        <h2>Pipeline</h2>
        <PipelineStepper steps={doc.steps} />
      </section>

      <ChatPublishCard doc={doc} onChanged={load} />

      <section className="card">
        <h2>Results</h2>
        <ArtifactViewer docId={docId} artifacts={doc.artifacts} refreshKey={doc.updated_at} />
      </section>
    </div>
  );
}
