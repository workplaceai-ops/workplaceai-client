
import React from "react";

interface DocumentPreviewProps {
  content: string;
}

export default function DocumentPreview({
  content,
}: DocumentPreviewProps) {
  return (
    <div className="max-h-[650px] overflow-auto rounded-lg
    border bg-gray-50 p-5">

      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-semibold text-gray-800">
          Extracted Document Content
        </h3>

        <span className="text-xs text-gray-500">
          Markdown
        </span>
      </div>

      {content ? (
        <pre className="whitespace-pre-wrap break-words
        font-sans text-sm leading-7 text-gray-800">
          {content}
        </pre>
      ) : (
        <p className="text-gray-500">
          No content extracted from this document.
        </p>
      )}

    </div>
  );
}

// This displays the extracted Markdown returned by Docling.