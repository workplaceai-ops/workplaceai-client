import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { api, errorMessage, streamChat } from "../../api";
import type { ChatDocument, ChatSource, HealthResponse } from "../../types";
import AnswerText, { citedNumbers } from "./AnswerText";
import SourceList from "./SourceList";

interface Message {
  id: number;
  role: "user" | "assistant";
  content: string;
  sources: ChatSource[];
  state: "streaming" | "done" | "stopped" | "error";
  error?: string;
  elapsedMs?: number;
}

const MAX_QUESTION = 2000;
const HISTORY_MESSAGES = 12;

/** Why the chatbot may not be able to answer right now (null = ready). */
function readinessProblem(h: HealthResponse | null): string | null {
  if (!h) return null;
  if (!h.ollama.available) return "The AI service (Ollama) is offline, so questions cannot be answered right now.";
  const missing = [h.chat.embedding_model, h.chat.chat_model].filter((m) => !m.installed).map((m) => m.model);
  if (missing.length) return `The AI model is not installed yet: ${missing.join(", ")}.`;
  if (!h.chat.qdrant.available) return "The document search database (Qdrant) is not reachable.";
  if (h.chat.published_documents === 0) return "No documents have been published to the chatbot yet.";
  if (!h.chat.in_sync) return "The search index is out of date. An administrator needs to re-publish the documents.";
  return null;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [docs, setDocs] = useState<ChatDocument[] | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [openSources, setOpenSources] = useState<Record<number, boolean>>({});
  const [highlight, setHighlight] = useState<{ message: number; n: number } | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const nextId = useRef(1);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesRef = useRef<Message[]>([]);
  messagesRef.current = messages;

  useEffect(() => {
    let alive = true;
    const load = () => {
      api.chatDocuments().then((d) => alive && setDocs(d)).catch(() => alive && setDocs([]));
      api.health().then((h) => alive && setHealth(h)).catch(() => alive && setHealth(null));
    };
    load();
    const t = setInterval(load, 30000);
    return () => {
      alive = false;
      clearInterval(t);
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  const patch = useCallback((id: number, change: (m: Message) => Message) => {
    setMessages((all) => all.map((m) => (m.id === id ? change(m) : m)));
  }, []);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    // Only finished turns go back to the server as context.
    const history = messagesRef.current
      .filter((m) => (m.state === "done" || m.state === "stopped") && m.content.trim())
      .slice(-HISTORY_MESSAGES)
      .map((m) => ({ role: m.role, content: m.content }));

    const userId = nextId.current++;
    const botId = nextId.current++;
    setMessages((all) => [
      ...all,
      { id: userId, role: "user", content: q, sources: [], state: "done" },
      { id: botId, role: "assistant", content: "", sources: [], state: "streaming" },
    ]);
    setInput("");
    setBusy(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      for await (const event of streamChat({ question: q, history }, controller.signal)) {
        if (event.type === "sources") patch(botId, (m) => ({ ...m, sources: event.sources }));
        else if (event.type === "token") patch(botId, (m) => ({ ...m, content: m.content + event.text }));
        else if (event.type === "done") patch(botId, (m) => ({ ...m, state: "done", elapsedMs: event.elapsed_ms }));
        else if (event.type === "error") patch(botId, (m) => ({ ...m, state: "error", error: event.message }));
      }
      patch(botId, (m) => (m.state === "streaming" ? { ...m, state: "done" } : m));
    } catch (e) {
      if (controller.signal.aborted) patch(botId, (m) => ({ ...m, state: "stopped" }));
      else patch(botId, (m) => ({ ...m, state: "error", error: errorMessage(e) }));
    } finally {
      setBusy(false);
      abortRef.current = null;
      inputRef.current?.focus();
    }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void ask(input);
    }
  };

  const newChat = () => {
    abortRef.current?.abort();
    setMessages([]);
    setOpenSources({});
    setHighlight(null);
    setInput("");
  };

  const showSource = (messageId: number, n: number) => {
    setOpenSources((o) => ({ ...o, [messageId]: true }));
    setHighlight({ message: messageId, n });
  };

  const problem = readinessProblem(health);
  const lastUserQuestion = [...messages].reverse().find((m) => m.role === "user")?.content;

  return (
    <div className="chat">
      <div className="chat-head">
        <div>
          <h1>Ask WorkMind</h1>
          <p className="muted">
            {docs === null
              ? "Loading…"
              : docs.length === 0
                ? "No documents are published yet."
                : `Answers come from ${docs.length} company document${docs.length === 1 ? "" : "s"}: ${docs.map((d) => d.title).join(", ")}.`}
          </p>
        </div>
        <button className="btn" onClick={newChat} disabled={messages.length === 0}>
          New chat
        </button>
      </div>

      {problem && (
        <div className="banner warn">
          {problem} <Link to="/">Open documents</Link>
        </div>
      )}

      <div className="chat-messages" aria-live="polite">
        {messages.length === 0 && (
          <div className="chat-empty">
            <p>Ask a question about your company documents, for example about policies, procedures or how-tos.</p>
            <p className="muted small">Answers include the sections they came from, so you can check them.</p>
          </div>
        )}
        {messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="msg msg-user">
              {m.content}
            </div>
          ) : (
            <div key={m.id} className="msg msg-bot">
              {m.content ? (
                <AnswerText text={m.content} onCite={(n) => showSource(m.id, n)} />
              ) : m.state === "streaming" ? (
                <span className="typing" aria-label="Searching the documents">
                  <i /> <i /> <i />
                </span>
              ) : null}
              {m.state === "streaming" && m.content && <span className="caret" />}
              {m.state === "stopped" && <p className="muted small">Stopped.</p>}
              {m.state === "error" && (
                <div className="banner bad">
                  <strong>Could not answer.</strong> {m.error}
                  {lastUserQuestion && !busy && (
                    <>
                      {" "}
                      <button className="linklike" onClick={() => void ask(lastUserQuestion)}>
                        Try again
                      </button>
                    </>
                  )}
                </div>
              )}
              <SourceList
                sources={m.sources}
                cited={citedNumbers(m.content)}
                open={!!openSources[m.id]}
                highlighted={highlight?.message === m.id ? highlight.n : null}
                onToggle={() => setOpenSources((o) => ({ ...o, [m.id]: !o[m.id] }))}
              />
            </div>
          ),
        )}
        <div ref={bottomRef} />
      </div>

      <form
        className="chat-composer"
        onSubmit={(e) => {
          e.preventDefault();
          void ask(input);
        }}
      >
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          rows={2}
          maxLength={MAX_QUESTION}
          placeholder="Type your question… (Enter to send, Shift+Enter for a new line)"
          aria-label="Your question"
        />
        {busy ? (
          <button type="button" className="btn" onClick={() => abortRef.current?.abort()}>
            Stop
          </button>
        ) : (
          <button className="btn primary" disabled={!input.trim()}>
            Send
          </button>
        )}
      </form>
    </div>
  );
}
