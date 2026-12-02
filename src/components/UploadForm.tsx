import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent, FormEvent, KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api, errorMessage } from "../api";

const TYPES = ["Employee Handbook", "Policy", "Contract", "Report", "Manual / SOP", "Meeting Notes", "Other"] as const;
const MAX_MB = 50;
const ACCEPT = [".pdf", ".docx", ".txt", ".md"];

interface Props {
  onUploaded?: () => void;
}

export default function UploadForm({ onUploaded }: Props) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState<string>(TYPES[0]);
  const [customType, setCustomType] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  const effectiveType = documentType === "Other" ? customType.trim() : documentType;

  function pick(f: File | undefined | null) {
    setError("");
    if (!f) return;
    const ext = f.name.slice(f.name.lastIndexOf(".")).toLowerCase();
    if (!ACCEPT.includes(ext)) return setError(`Unsupported file type "${ext}". Use ${ACCEPT.join(", ")}.`);
    if (f.size > MAX_MB * 1024 * 1024) return setError(`File is larger than ${MAX_MB} MB.`);
    if (f.size === 0) return setError("That file is empty.");
    setFile(f);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) return setError("Choose a file first.");
    if (!effectiveType) return setError("Enter a document type.");
    setBusy(true);
    setError("");
    try {
      const doc = await api.upload({
        file,
        documentType: effectiveType,
        title: title.trim(),
        description: description.trim(),
        notes: notes.trim(),
      });
      onUploaded?.();
      navigate(`/documents/${doc.doc_id}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    pick(e.dataTransfer.files?.[0]);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
  };

  return (
    <form onSubmit={submit} className="form">
      <div
        className={`dropzone ${dragging ? "dragging" : ""} ${file ? "has-file" : ""}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        role="button"
        tabIndex={0}
        onKeyDown={onKey}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT.join(",")}
          hidden
          onChange={(e: ChangeEvent<HTMLInputElement>) => pick(e.target.files?.[0])}
        />
        {file ? (
          <>
            <strong>{file.name}</strong>
            <span className="muted">{(file.size / 1024).toFixed(0)} KB · click to change</span>
          </>
        ) : (
          <>
            <strong>Drop a file here or click to browse</strong>
            <span className="muted">PDF (all 3 parsers), DOCX, TXT or MD · up to {MAX_MB} MB</span>
          </>
        )}
      </div>

      <label>
        Document type <span className="req">*</span>
        <select value={documentType} onChange={(e) => setDocumentType(e.target.value)}>
          {TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      {documentType === "Other" && (
        <label>
          Your document type <span className="req">*</span>
          <input value={customType} onChange={(e) => setCustomType(e.target.value)} maxLength={100} placeholder="e.g. Safety Data Sheet" />
        </label>
      )}
      <label>
        Title <span className="opt">optional</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={300} placeholder="Overrides the title detected by the parsers" />
      </label>
      <label>
        Description <span className="opt">optional</span>
        <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} placeholder="What is this document about?" />
      </label>
      <label>
        Notes <span className="opt">optional</span>
        <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={4000} placeholder="e.g. Appendices are numbered A, B, C. Ignore the cover page." />
      </label>

      {error && <p className="error">{error}</p>}
      <button className="btn primary" disabled={busy}>
        {busy ? "Uploading…" : "Upload & process"}
      </button>
    </form>
  );
}
