import { useMemo, useState } from "react";

interface Props {
  data: unknown;
  filename?: string;
}

export default function JsonView({ data, filename = "data.json" }: Props) {
  const [copied, setCopied] = useState(false);
  const text = useMemo(() => JSON.stringify(data, null, 2), [data]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable (e.g. insecure context) */
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="json-tools">
        <button className="btn small" onClick={copy}>
          {copied ? "Copied" : "Copy"}
        </button>
        <button className="btn small" onClick={download}>
          Download
        </button>
        <span className="muted small">{(text.length / 1024).toFixed(1)} KB</span>
      </div>
      <pre className="json">{text}</pre>
    </div>
  );
}
