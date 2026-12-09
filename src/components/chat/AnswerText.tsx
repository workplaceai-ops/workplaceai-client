import ReactMarkdown, { defaultUrlTransform } from "react-markdown";

interface Props {
  text: string;
  /** Called when the reader clicks a citation badge such as [2]. */
  onCite: (n: number) => void;
}

// "[2]" -> a markdown link with a private "cite:" address, rendered as a badge below.
const withCitationLinks = (text: string) => text.replace(/\[(\d{1,2})\](?!\()/g, "[$1](cite:$1)");

export default function AnswerText({ text, onCite }: Props) {
  return (
    <div className="md">
      <ReactMarkdown
        // Markdown from the model is never allowed to inject HTML; only our own cite: links are added to the safe defaults.
        urlTransform={(url) => (url.startsWith("cite:") ? url : defaultUrlTransform(url))}
        components={{
          a({ href, children }) {
            if (href?.startsWith("cite:")) {
              const n = Number(href.slice(5));
              return (
                <button type="button" className="cite" onClick={() => onCite(n)} title={`Show source ${n}`}>
                  {n}
                </button>
              );
            }
            return (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            );
          },
        }}
      >
        {withCitationLinks(text)}
      </ReactMarkdown>
    </div>
  );
}

/** Which source numbers the answer cites, e.g. "… [1][3]" -> {1, 3}. */
export function citedNumbers(text: string): Set<number> {
  return new Set([...text.matchAll(/\[(\d{1,2})\]/g)].map((m) => Number(m[1])));
}
