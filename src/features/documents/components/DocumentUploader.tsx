
import React, { useRef } from "react";

interface DocumentUploaderProps {
  file: File | null;
  loading: boolean;
  onFileSelect: (file: File | null) => void;
  onUpload: () => void;
}

const MAX_FILE_SIZE = 25 * 1024 * 1024;

const ALLOWED_EXTENSIONS = [
  ".pdf",
  ".docx",
  ".xlsx",
  ".pptx",
  ".html",
  ".htm",
  ".md",
  ".txt",
  ".png",
  ".jpg",
  ".jpeg",
  ".tiff",
  ".tif",
];

export default function DocumentUploader({
  file,
  loading,
  onFileSelect,
  onUpload,
}: DocumentUploaderProps) {

  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFile = event.target.files?.[0] || null;

    if (!selectedFile) return;

    const extension = selectedFile.name
      .substring(selectedFile.name.lastIndexOf("."))
      .toLowerCase();

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      alert("Unsupported file format.");
      event.target.value = "";
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      alert("Maximum file size is 25 MB.");
      event.target.value = "";
      return;
    }

    onFileSelect(selectedFile);
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">

      <h2 className="mb-2 text-lg font-semibold">
        Upload Documents
      </h2>

      <p className="mb-5 text-sm text-gray-500">
        Upload company documents for AI processing
        and verification.
      </p>

      <div
        onClick={() => inputRef.current?.click()}
        className="cursor-pointer rounded-xl border-2 border-dashed
        border-gray-300 p-10 text-center transition
        hover:border-blue-500 hover:bg-blue-50"
      >
        <div className="mb-3 text-4xl">📁</div>

        <p className="font-medium">
          Click to select a document
        </p>

        <p className="mt-2 text-sm text-gray-500">
          PDF, DOCX, XLSX, PPTX, HTML, TXT and images
        </p>

        <p className="mt-1 text-xs text-gray-400">
          Maximum size: 25 MB
        </p>

        <input
          ref={inputRef}
          type="file"
          hidden
          accept={ALLOWED_EXTENSIONS.join(",")}
          onChange={handleFileChange}
        />
      </div>

      {file && (
        <div className="mt-5 flex items-center justify-between
        rounded-lg bg-gray-50 p-4">

          <div className="min-w-0">
            <p className="truncate text-sm font-medium">
              {file.name}
            </p>

            <p className="text-xs text-gray-500">
              {(file.size / 1024 / 1024).toFixed(2)} MB
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              onFileSelect(null);
              if (inputRef.current) {
                inputRef.current.value = "";
              }
            }}
            disabled={loading}
            className="ml-3 text-sm text-red-600"
          >
            Remove
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={onUpload}
        disabled={!file || loading}
        className="mt-5 w-full rounded-lg bg-blue-600
        px-5 py-3 font-medium text-white
        hover:bg-blue-700 disabled:cursor-not-allowed
        disabled:bg-gray-400"
      >
        {loading ? "Processing document..." : "Upload & Parse"}
      </button>

    </div>
  );
}

