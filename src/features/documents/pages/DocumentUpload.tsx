
import React, { useState } from "react";

import DocumentUploader from "../components/DocumentUploader";
import DocumentPreview from "../components/DocumentPreview";
import JsonViewer from "../components/JsonViewer";

import { uploadDocument } from "../services/documents.api";

import type {
  DocumentParseResponse,
  DocumentUploadProps,
  DocumentTab,
} from "../types/document.types";

export default function DocumentUpload({
  userRole,
  accessToken,
}: DocumentUploadProps) {

  const [file, setFile] = useState<File | null>(null);

  const [result, setResult] =
    useState<DocumentParseResponse | null>(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [activeTab, setActiveTab] =
    useState<DocumentTab>("preview");

  const normalizedRole = userRole.toLowerCase().replace(/-/g, "_");

  if (!["admin", "team_lead"].includes(normalizedRole)) {
    return (
      <div className="rounded-xl border bg-white p-10 text-center">
        <h2 className="text-xl font-semibold">
          Access Denied
        </h2>

        <p className="mt-2 text-gray-500">
          You don't have permission to manage documents.
        </p>
      </div>
    );
  }

  const handleUpload = async () => {
    if (!file) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await uploadDocument(file, accessToken);

      setResult(response);
      setActiveTab("preview");

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Document processing failed."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">

      {/* Page Header */}

      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Document Management
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Upload, process and verify documents
          for WorkplaceAI Copilot.
        </p>
      </div>

      {/* Upload Component */}

      <DocumentUploader
        file={file}
        loading={loading}
        onFileSelect={(selectedFile) => {
          setFile(selectedFile);
          setResult(null);
          setError("");
        }}
        onUpload={handleUpload}
      />

      {/* Error */}

      {error && (
        <div className="rounded-lg border border-red-200
        bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Loading */}

      {loading && (
        <div className="rounded-lg border bg-blue-50 p-5
        text-center text-blue-700">
          <p className="font-medium">
            Processing your document...
          </p>

          <p className="mt-1 text-sm">
            Docling is extracting text, tables and structure.
            Please wait.
          </p>
        </div>
      )}

      {/* Results */}

      {result && (
        <div className="space-y-5 rounded-xl border
        bg-white p-6 shadow-sm">

          <div className="flex flex-wrap items-center
          justify-between gap-3">

            <div>
              <h2 className="text-lg font-semibold">
                Document Verification
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                {result.filename}
              </p>

              <p className="mt-1 text-xs text-gray-400">
                Document ID: {result.document_id}
              </p>
            </div>

            <span className="rounded-full bg-green-100
            px-4 py-2 text-sm font-medium text-green-700">
              {result.status}
            </span>

          </div>

          {/* Tabs */}

          <div className="flex gap-5 border-b">

            <button
              type="button"
              onClick={() => setActiveTab("preview")}
              className={`pb-3 text-sm font-medium ${
                activeTab === "preview"
                  ? "border-b-2 border-blue-600 text-blue-600"
                  : "text-gray-500"
              }`}
            >
              Extracted Content
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("json")}
              className={`pb-3 text-sm font-medium ${
                activeTab === "json"
                  ? "border-b-2 border-blue-600 text-blue-600"
                  : "text-gray-500"
              }`}
            >
              Structured JSON
            </button>

          </div>

          {/* Content */}

          {activeTab === "preview" && (
            <DocumentPreview content={result.content} />
          )}

          {activeTab === "json" && (
            <JsonViewer data={result.structured_data} />
          )}

        </div>
      )}

    </div>
  );
}


// This connects all the components.