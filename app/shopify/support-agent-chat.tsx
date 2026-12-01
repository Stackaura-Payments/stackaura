"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUp, Plus, Sparkles } from "lucide-react";

type Message = { role: "user" | "assistant"; text: string };
export default function SupportAgentChat({ shop, enabled, greeting }: { shop: string; enabled: boolean; greeting?: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const session = useRef("");
  const busy = useRef(false);
  const end = useRef<HTMLDivElement>(null);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => { controller.current?.abort(); session.current = crypto.randomUUID(); setMessages([]); setError(""); setDraft(""); return () => controller.current?.abort(); }, [shop]);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [messages, pending]);
  async function send(event: FormEvent) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || busy.current || !shop || !enabled) return;
    busy.current = true; setPending(true); setError("");
    const currentSession = session.current;
    setMessages(previous => [...previous, { role: "user", text: message }]); setDraft("");
    const abort = new AbortController(); controller.current = abort;
    try {
      const response = await fetch("/shopify/support-agent/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ shop, message, sessionId: currentSession }), signal: abort.signal });
      const data = await response.json();
      if (!response.ok || typeof data.reply !== "string" || !data.reply.trim()) throw new Error("Your message could not be answered. Please try again.");
      if (session.current === currentSession) setMessages(previous => [...previous, { role: "assistant", text: data.reply }]);
    } catch {
      if (session.current === currentSession && !abort.signal.aborted) { setError("We couldn’t get a reply. Your message is ready to resend."); setDraft(message); }
    } finally { busy.current = false; setPending(false); }
  }
  return <section aria-label="Support Agent chat" className="overflow-hidden rounded-3xl border border-[var(--shopify-border)] bg-[var(--shopify-surface)] text-[var(--shopify-text)]">
    <div className="flex items-center justify-between border-b border-[var(--shopify-border)] px-6 py-4"><div className="flex items-center gap-3"><Sparkles className="text-[var(--shopify-link)]" size={22}/><div><h2 className="font-semibold">Stackaura Assistant</h2><p className="text-xs text-[var(--shopify-muted)]">Your space for support</p></div></div><button type="button" disabled={pending} onClick={() => { session.current = crypto.randomUUID(); setMessages([]); setError(""); setDraft(""); }} className="flex items-center gap-2 rounded-full border border-[var(--shopify-border)] px-3 py-2 text-sm disabled:opacity-50"><Plus size={16}/>New chat</button></div>
    <div className="flex h-[min(58vh,560px)] min-h-80 flex-col overflow-y-auto px-5 py-8 sm:px-10">
      {!messages.length ? <div className="m-auto max-w-lg text-center"><div aria-hidden="true" className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-[#c4f879] via-[#67d8b1] to-[#217a64] shadow-[0_0_65px_#67d8b133]"><Sparkles size={36} color="#102621"/></div><p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--shopify-muted)]">A little help, whenever you need it</p><h3 className="text-3xl font-semibold">How can I help you today?</h3><p className="mt-4 text-sm text-[var(--shopify-muted)]">{greeting || "Ask about payments, checkout, or getting started."}</p><div className="mt-8 flex flex-wrap justify-center gap-2">{["How does checkout work?", "Help with a payment", "Getting started"].map(prompt => <button type="button" key={prompt} onClick={() => setDraft(prompt)} className="rounded-full border border-[var(--shopify-border)] px-4 py-2 text-sm hover:bg-[var(--shopify-inset)]">{prompt}</button>)}</div></div> : <div role="log" aria-live="polite" className="mx-auto w-full max-w-3xl space-y-5">{messages.map((message, index) => <div key={index} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}><div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-5 py-3 text-sm leading-7 ${message.role === "user" ? "bg-[#217a64] text-white" : "border border-[var(--shopify-border)] bg-[var(--shopify-inset)]"}`}><span className="sr-only">{message.role === "user" ? "You" : "Assistant"}: </span>{message.text}</div></div>)}{pending && <p role="status" className="text-sm text-[var(--shopify-muted)]">Thinking…</p>}</div>}
      <div ref={end}/>
    </div>
    <form onSubmit={send} className="mx-auto max-w-4xl px-5 pb-6 sm:px-10">
      {error && <p role="alert" className="mb-3 text-sm text-[var(--shopify-text)]">{error}</p>}
      <div className="rounded-2xl bg-gradient-to-r from-[#c4f879] to-[#67d8b1] p-px"><div className="flex items-end gap-3 rounded-2xl bg-[var(--shopify-surface)] p-4"><textarea aria-label="Message the assistant" rows={2} maxLength={2000} value={draft} onChange={event => setDraft(event.target.value)} placeholder="Ask me anything about your store…" disabled={pending || !enabled || !shop} className="min-w-0 flex-1 resize-none bg-transparent text-sm outline-none disabled:opacity-50"/><button aria-label="Send message" disabled={pending || !draft.trim() || !enabled || !shop} className="rounded-full bg-[#217a64] p-3 text-white disabled:opacity-40"><ArrowUp size={20}/></button></div></div>
      <p className="mt-3 text-center text-xs text-[var(--shopify-muted)]">{!shop ? "Connect your store to start chatting." : !enabled ? "Enable the Support Agent in settings to start chatting." : "AI can make mistakes. Check important details with your support team."}</p>
    </form>
  </section>;
}
