import { useState } from "react";
import { Link } from "react-router-dom";
import { api, errorMessage } from "../api";
import type { ArtifactKey, DocumentDetailData } from "../types";
import { formatDate } from "./DocumentList";

interface Props {
  doc: DocumentDetailData;
  onChanged: () => void;
}

/** Admin control: publish the final JSON to the employee chatbot, or take it off. */
export default function ChatPublishCard({ doc, onChanged }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const chat = doc.chat;
  const processing = doc.status === "pending" || doc.status === "running";
  const hasFinal = doc.artifacts["final" as ArtifactKey];
  const usedFallback = doc.steps.some((s) => s.key === "final_reconciliation" && s.fallback_used);

  async function act(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      onChanged();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const publish = () => act(() => api.publish(doc.doc_id));
  const unpublish = () => {
    if (window.confirm("Remove this document from the chatbot? Employees will no longer get answers from it.")) {
      void act(() => api.unpublish(doc.doc_id));
    }
  };

  return (
    <section className="card">
      <h2>Chatbot</h2>
      {error && <p className="error">{error}</p>}

      {chat.state === "indexing" && (
        <p>
          <span className="spin step-icon">◐</span> Publishing: splitting the document, creating embeddings and storing them. This can take a few minutes.
        </p>
      )}

      {chat.state === "indexed" && (
        <>
          <p>
            <span className="pill pill-ok">Published</span>{" "}
            <span className="muted">
              {chat.chunks} chunks · {chat.embedding_model} · {formatDate(chat.indexed_at)}
            </span>
          </p>
          <div className="detail-actions">
            <Link className="btn" to="/chat">
              Open chat
            </Link>
            <button className="btn" onClick={publish} disabled={busy || processing}>
              Re-publish
            </button>
            <button className="btn danger" onClick={unpublish} disabled={busy}>
              Unpublish
            </button>
          </div>
        </>
      )}

      {(chat.state === "none" || chat.state === "failed") && (
        <>
          {chat.state === "failed" && (
            <div className="banner bad">
              <strong>Publishing failed.</strong> {chat.error}
            </div>
          )}
          {chat.state === "none" && (
            <p className="muted">Not published. Employees cannot ask questions about this document yet.</p>
          )}
          {usedFallback && hasFinal && (
            <div className="banner warn">
              The final file is a <strong>fallback</strong> (the Qwen reconciliation did not run), so the content has not been cross-checked. Review the
              Final tab before publishing.
            </div>
          )}
          <button className="btn primary" onClick={publish} disabled={busy || processing || !hasFinal}>
            {chat.state === "failed" ? "Try again" : "Publish to chatbot"}
          </button>
          {!hasFinal && <p className="muted small">The final structured JSON is not ready yet.</p>}
        </>
      )}
    </section>
  );
}
