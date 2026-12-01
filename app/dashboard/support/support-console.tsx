"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, Mic, Plus, Sparkles, Square } from "lucide-react";
import { apiFetch } from "../../lib/api";
import {
  cn,
  lightProductCompactGhostButtonClass,
  lightProductInsetPanelClass,
  lightProductPanelClass,
  lightProductSectionEyebrowClass,
  lightProductStatusPillClass,
} from "../console-ui";

type VoiceRecognition = {
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function voiceRecognitionConstructor() {
  if (typeof window === "undefined") return;
  const browser = window as Window & {
    SpeechRecognition?: new () => VoiceRecognition;
    webkitSpeechRecognition?: new () => VoiceRecognition;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

type MerchantSeed = {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  planCode: string;
} | null;

type GatewayState = {
  connected: boolean;
  [key: string]: unknown;
};

type SupportCitation = {
  id: string;
  title: string;
  url: string;
  excerpt: string;
  source: string;
};

type ConversationSummary = {
  id: string;
  title: string;
  status: string;
  lastMessageAt: string;
  preview: string;
  lastMessageRole: string | null;
  escalation: {
    id: string;
    status: string;
    emailTo: string;
    sentAt: string | null;
  } | null;
};

type ConversationDetail = {
  id: string;
  merchantId: string;
  title: string;
  status: string;
  lastMessageAt: string;
  escalatedAt: string | null;
  createdAt: string;
  updatedAt: string;
  messages: Array<{
    id: string;
    role: string;
    // GPT-5.4 Responses integrations may optionally preserve assistant phase metadata.
    phase?: "commentary" | "final_answer" | null;
    content: string;
    citations: SupportCitation[];
    contextSnapshot: unknown;
    createdAt: string;
  }>;
  escalations: Array<{
    id: string;
    reason: string;
    summary: string;
    emailTo: string;
    status: string;
    sentAt: string | null;
    failureMessage: string | null;
    createdAt: string;
  }>;
};

type MerchantContext = {
  merchant: {
    id: string;
    name: string;
    email: string;
    accountStatus: string;
    planCode: string;
    currentEnvironment: string;
  };
  gateways: {
    connectedCount: number;
    ozow: GatewayState;
    yoco: GatewayState;
    paystack: GatewayState;
  };
  apiKeys: {
    activeCount: number;
    testKeyCount: number;
    liveKeyCount: number;
    latestCreatedAt: string | null;
    latestLastUsedAt: string | null;
  };
  onboarding: {
    completed: boolean;
    status: string;
    detail: string;
  };
  payments: {
    totalPayments: number;
    successRate: number;
    recentFailures: Array<{
      reference: string;
      status: string;
      gateway: string | null;
      updatedAt: string;
    }>;
    recentRoutingIssues: Array<{
      reference: string;
      status: string;
      routeSummary: string;
      fallbackCount: number;
      createdAt: string;
    }>;
  };
  payouts: {
    pendingCount: number;
    failedCount: number;
    recent: Array<{
      reference: string;
      status: string;
      amountCents: number;
      currency: string;
      provider: string | null;
      createdAt: string;
    }>;
  };
  kyc: {
    tracked: boolean;
    status: string;
    detail: string;
  };
  supportInboxEmail: string;
  generatedAt: string;
};

const suggestionPrompts = [
  "How does checkout work?",
  "Help with a payment",
  "Getting started",
];

function formatDateTime(value: string | null | undefined) {
  if (!value) return "Not available";
  return new Intl.DateTimeFormat("en-ZA", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function gatewayLabel(gateway: string) {
  return gateway.charAt(0).toUpperCase() + gateway.slice(1).toLowerCase();
}

function connectedLabel(connection: GatewayState) {
  return connection.connected ? "Connected" : "Not connected";
}

function normalizeErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong";
}

export default function SupportConsole({ merchant }: { merchant: MerchantSeed }) {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversation, setActiveConversation] = useState<ConversationDetail | null>(null);
  const [merchantContext, setMerchantContext] = useState<MerchantContext | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [escalating, setEscalating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [voiceAvailable, setVoiceAvailable] = useState(false);
  const [listening, setListening] = useState(false);
  const voice = useRef<VoiceRecognition | null>(null);
  const thread = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVoiceAvailable(Boolean(voiceRecognitionConstructor()));
    return () => {
      const recognition = voice.current;
      voice.current = null;
      recognition?.abort();
    };
  }, []);

  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [activeConversation, sending]);

  function toggleVoice() {
    if (voice.current) {
      voice.current.stop();
      return;
    }
    const Recognition = voiceRecognitionConstructor();
    if (!Recognition) return;
    const recognition = new Recognition();
    recognition.lang = navigator.language;
    recognition.onresult = (event) => {
      if (voice.current !== recognition) return;
      const transcript = event.results[0]?.[0]?.transcript.trim();
      if (transcript) setInput((draft) => [draft.trim(), transcript].filter(Boolean).join(" "));
    };
    recognition.onerror = (event) => {
      if (voice.current === recognition && event.error !== "aborted") {
        setError("Voice input is unavailable. Check microphone access or type your message.");
      }
    };
    recognition.onend = () => {
      if (voice.current !== recognition) return;
      voice.current = null;
      setListening(false);
    };
    try {
      voice.current = recognition;
      recognition.start();
      setListening(true);
      setError(null);
    } catch {
      voice.current = null;
      setError("Could not start voice input. You can still type your message.");
    }
  }

  const activeConversationId = activeConversation?.id ?? null;

  useEffect(() => {
    async function run() {
      if (!merchant?.id) {
        setConversations([]);
        setActiveConversation(null);
        setMerchantContext(null);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const data = (await apiFetch(
          `/v1/support/conversations?merchantId=${encodeURIComponent(merchant.id)}`,
        )) as {
          merchantContext: MerchantContext;
          conversations: ConversationSummary[];
        };

        setMerchantContext(data.merchantContext);
        setConversations(data.conversations);

      } catch (loadError) {
        setError(normalizeErrorMessage(loadError));
      } finally {
        setLoading(false);
      }
    }

    void run();
  }, [merchant?.id]);

  const merchantBadge = useMemo(() => {
    if (!merchant) return "No workspace selected";
    return `${merchant.name} · ${merchant.planCode} plan`;
  }, [merchant]);

  async function refreshConversations(preferredConversationId?: string | null) {
    if (!merchant?.id) {
      return;
    }

    const data = (await apiFetch(
      `/v1/support/conversations?merchantId=${encodeURIComponent(merchant.id)}`,
    )) as {
      merchantContext: MerchantContext;
      conversations: ConversationSummary[];
    };

    setMerchantContext(data.merchantContext);
    setConversations(data.conversations);

    const nextConversationId =
      preferredConversationId || data.conversations[0]?.id || null;

    if (nextConversationId) {
      await openConversation(nextConversationId);
    } else {
      setActiveConversation(null);
    }
  }

  async function openConversation(conversationId: string) {
    const detail = (await apiFetch(`/v1/support/conversations/${conversationId}`)) as {
      merchantContext: MerchantContext;
      conversation: ConversationDetail;
    };

    setMerchantContext(detail.merchantContext);
    setActiveConversation(detail.conversation);
  }

  async function sendMessage(message: string) {
    if (!merchant?.id) {
      return;
    }

    const trimmed = message.trim();
    if (!trimmed || sending || listening) {
      return;
    }

    setSending(true);
    setError(null);
    setSuccess(null);

    try {
      const response = (await apiFetch("/v1/support/chat", {
        method: "POST",
        body: JSON.stringify({
          merchantId: merchant.id,
          message: trimmed,
          conversationId: activeConversationId,
        }),
      })) as {
        merchantContext: MerchantContext;
        escalationRecommended: boolean;
        escalationReason: string | null;
        conversation: ConversationDetail;
      };

      setInput("");
      setMerchantContext(response.merchantContext);
      setActiveConversation(response.conversation);
      await refreshConversations(response.conversation.id);

      if (response.escalationRecommended) {
        setSuccess(
          `The AI recommends escalating this to human support${response.escalationReason ? ` because it involves ${response.escalationReason}` : ""}.`,
        );
      }
    } catch (sendError) {
      setError(normalizeErrorMessage(sendError));
    } finally {
      setSending(false);
    }
  }

  async function escalateConversation() {
    if (!activeConversationId) {
      return;
    }

    setEscalating(true);
    setError(null);
    setSuccess(null);

    try {
      const response = (await apiFetch(
        `/v1/support/conversations/${activeConversationId}/escalate`,
        {
          method: "POST",
          body: JSON.stringify({
            reason: "Merchant requested human support from the dashboard support console",
          }),
        },
      )) as {
        supportInboxEmail: string;
        escalation: {
          status: string;
          emailTo: string;
          alreadyEscalated: boolean;
        };
        conversation: ConversationDetail;
      };

      setActiveConversation(response.conversation);
      await refreshConversations(response.conversation.id);
      setSuccess(
        response.escalation.alreadyEscalated
          ? `This conversation was already handed off to the support team behind ${response.escalation.emailTo}.`
          : `This conversation was handed off to the support team behind ${response.escalation.emailTo}.`,
      );
    } catch (escalateError) {
      setError(normalizeErrorMessage(escalateError));
    } finally {
      setEscalating(false);
    }
  }

  const disabled = !merchant?.id;

  return (
    <section className="shopify-embedded-shell mt-8 min-w-0 space-y-5">
      <div className="shopify-embedded-shell min-w-0 overflow-hidden border border-[var(--shopify-border)] bg-[var(--shopify-surface)] text-[var(--shopify-text)]" style={{ borderRadius: 24 }}>
        <div className="border-b border-[var(--shopify-border)] px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Sparkles size={24} className="text-[var(--shopify-link)]" aria-hidden="true" />
              <div>
                <h2 className="font-semibold">Stackaura Assistant</h2>
                <p className="text-sm text-[var(--shopify-muted)]">Your space for support</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={loading || sending || escalating || listening}
                onClick={() => {
                  setActiveConversation(null);
                  setInput("");
                  setError(null);
                  setSuccess(null);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--shopify-border)] px-4 py-2 text-sm hover:bg-[var(--shopify-inset)] disabled:opacity-50"
              >
                <Plus size={16} aria-hidden="true" /> New chat
              </button>
            </div>
          </div>

          {error ? (
            <div className="mt-4 rounded-2xl border border-amber-300/70 bg-amber-50/85 px-4 py-3 text-sm text-amber-800">
              {error}
            </div>
          ) : null}

          {success ? (
            <div className="mt-4 rounded-2xl border border-emerald-300/70 bg-emerald-50/85 px-4 py-3 text-sm text-emerald-800">
              {success}
            </div>
          ) : null}
        </div>

        <div ref={thread} role="log" aria-label="Support conversation" className={cn("px-5 sm:px-8", activeConversation ? "max-h-[58vh] min-h-80 space-y-4 overflow-y-auto py-6" : "grid min-h-[min(54vh,420px)] place-items-center")}>
          {activeConversation?.messages?.length ? (
            activeConversation.messages.map((message) => {
              const assistant = message.role === "ASSISTANT";

              return (
                <div
                  key={message.id}
                  className={cn(
                    "w-fit max-w-[90%] rounded-2xl px-5 py-3 sm:max-w-[78%]",
                    assistant
                      ? "border border-[var(--shopify-border)] bg-[var(--shopify-inset)]"
                      : "ml-auto bg-[#217a64] text-white",
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-xs font-medium opacity-80">
                      {assistant ? "Stackaura AI" : "You"}
                    </div>
                    <div className="text-xs opacity-80">{formatDateTime(message.createdAt)}</div>
                  </div>

                  <div className="mt-3 whitespace-pre-wrap break-words text-sm leading-7">
                    {message.content}
                  </div>

                  {assistant && message.citations.length > 0 ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {message.citations.map((citation) => (
                        <a
                          key={`${message.id}-${citation.id}`}
                          href={citation.url}
                          className={cn(
                            lightProductCompactGhostButtonClass,
                            "rounded-full px-3 py-2 text-xs text-[#425466]",
                          )}
                        >
                          {citation.title}
                        </a>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })
          ) : (
            <div className="mx-auto max-w-xl px-3 py-10 text-center sm:py-12">
              <div className="mx-auto mb-7 grid size-24 place-items-center rounded-full bg-gradient-to-br from-[#c4f879] via-[#67d8b1] to-[#217a64] text-emerald-950 shadow-[0_0_55px_#67d8b133]">
                <Sparkles size={36} aria-hidden="true" />
              </div>
              <h3 className="text-3xl font-semibold">How can I help you today?</h3>
              <p className="mt-3 text-sm text-[var(--shopify-muted)]">
                Hi there, how can we help you today?
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
            {suggestionPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={disabled || sending}
                onClick={() => setInput(prompt)}
                className={cn(
                  "rounded-full border border-[var(--shopify-border)] px-4 py-2 text-sm hover:bg-[var(--shopify-inset)]",
                  (disabled || sending) && "cursor-not-allowed opacity-60",
                )}
              >
                {prompt}
              </button>
            ))}
          </div>
            </div>
          )}
        </div>

        <form className="mx-auto max-w-[880px] px-5 pb-6 sm:px-8" onSubmit={(event) => {
          event.preventDefault();
          void sendMessage(input);
        }}>
          <div className="focus-within:ring-2 focus-within:ring-emerald-500" style={{ borderRadius: 18, backgroundImage: "linear-gradient(100deg, #c4f879, #67d8b1)", padding: 1 }}>
            <div className="flex items-center gap-2 bg-[var(--shopify-surface)] p-3" style={{ borderRadius: 17 }}>
              <label htmlFor="support-message" className="sr-only">Message</label>
              <textarea id="support-message" value={input} rows={2}
                onChange={(event) => setInput(event.target.value)}
                placeholder={disabled ? "Select a merchant workspace first" : "Ask about your merchant workspace…"}
                disabled={disabled || sending}
                className="min-w-0 flex-1 resize-none bg-transparent p-2 text-sm outline-none"
              />
              {voiceAvailable && (
                <button type="button" disabled={disabled || sending} aria-pressed={listening}
                  aria-label={listening ? "Stop dictation" : "Dictate"}
                  className="rounded-full border border-[var(--shopify-border)] p-3 disabled:opacity-50"
                  onClick={toggleVoice}>
                  {listening ? <Square size={18} /> : <Mic size={18} />}
                </button>
              )}
              <button type="submit" aria-label="Send message"
                className="rounded-full bg-[#217a64] p-3 text-white disabled:opacity-40"
                disabled={disabled || sending || listening || !input.trim()}>
                <ArrowUp size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
          <p className="mt-3 text-center text-xs text-[var(--shopify-muted)]">AI can make mistakes. Check important details with your support team.</p>
          {activeConversationId && (
            <button type="button" onClick={escalateConversation} disabled={escalating || sending}
              className="mx-auto mt-3 block text-sm text-[var(--shopify-link)] underline disabled:opacity-50">
              {escalating ? "Escalating…" : "Escalate to human"}
            </button>
          )}
          {sending && <p role="status" className="mt-2 text-sm text-[var(--shopify-muted)]">Stackaura Assistant is replying…</p>}
        </form>
      </div>

        <details className="rounded-2xl border border-[var(--shopify-border)] px-5 py-4">
          <summary className="cursor-pointer text-sm text-[var(--shopify-muted)]">Conversation history</summary>
          <div className="mt-3 flex flex-wrap gap-2">
            {conversations.length === 0 ? (
              <span className="text-sm text-[#6b7c93]">
                {loading ? "Loading conversations..." : "No support conversations yet."}
              </span>
            ) : (
              conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  type="button"
                  disabled={loading || sending || escalating || listening}
                  onClick={() => void openConversation(conversation.id)}
                  className={cn(
                    lightProductCompactGhostButtonClass,
                    "max-w-full rounded-2xl px-4 py-3 text-left",
                    activeConversationId === conversation.id &&
                      "border-white/56 bg-[linear-gradient(180deg,rgba(122,115,255,0.18),rgba(160,233,255,0.16))] text-[#0a2540]",
                  )}
                >
                  <div className="truncate text-sm font-semibold">{conversation.title}</div>
                  <div className="mt-1 truncate text-xs text-[#6b7c93]">
                    {conversation.preview || "Conversation ready"}
                  </div>
                </button>
              ))
            )}
          </div>
        </details>

      <details className="rounded-2xl border border-[var(--shopify-border)] px-5 py-4">
        <summary className="cursor-pointer text-sm text-[var(--shopify-muted)]">Merchant context and support</summary>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm text-[var(--shopify-muted)]">{merchantBadge}</span>
        </div>
        <aside className="mt-4 grid gap-4 md:grid-cols-2">
        <div className={cn(lightProductPanelClass, "p-5")}>
          <div className={lightProductSectionEyebrowClass}>Merchant context</div>
          <div className="mt-3 text-xl font-semibold text-[#0a2540]">
            {merchantContext?.merchant.name || merchant?.name || "No merchant selected"}
          </div>
          <div className="mt-2 text-sm text-[#425466]">
            {merchantContext?.merchant.email || merchant?.email || "Support answers are grounded in the selected workspace."}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <span className={lightProductStatusPillClass("violet")}>
              {merchantContext?.merchant.planCode || merchant?.planCode || "growth"} plan
            </span>
            <span
              className={lightProductStatusPillClass(
                merchantContext?.merchant.accountStatus === "ACTIVE" ? "success" : "warning",
              )}
            >
              {merchantContext?.merchant.accountStatus || (merchant?.isActive ? "ACTIVE" : "PENDING")}
            </span>
            <span className={lightProductStatusPillClass("muted")}>
              {merchantContext?.merchant.currentEnvironment || "unknown"} mode
            </span>
          </div>
        </div>

        <div className={cn(lightProductPanelClass, "p-5")}>
          <div className="text-xs uppercase tracking-[0.22em] text-[#6b7c93]">Gateways</div>
          <div className="mt-4 grid gap-3">
            {merchantContext ? (
              (["ozow", "yoco", "paystack"] as const).map((gateway) => (
                <div key={gateway} className={cn(lightProductInsetPanelClass, "p-4")}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-semibold text-[#0a2540]">{gatewayLabel(gateway)}</div>
                    <span
                      className={lightProductStatusPillClass(
                        merchantContext.gateways[gateway].connected ? "success" : "muted",
                      )}
                    >
                      {connectedLabel(merchantContext.gateways[gateway])}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-sm text-[#6b7c93]">Load a merchant to view gateway state.</div>
            )}
          </div>
        </div>

        <div className={cn(lightProductPanelClass, "p-5")}>
          <div className="text-xs uppercase tracking-[0.22em] text-[#6b7c93]">API keys & onboarding</div>
          <div className="mt-4 grid gap-3">
            <div className={cn(lightProductInsetPanelClass, "p-4")}>
              <div className="text-sm font-semibold text-[#0a2540]">
                {merchantContext?.apiKeys.activeCount ?? 0} active key(s)
              </div>
              <div className="mt-2 text-sm text-[#425466]">
                {merchantContext
                  ? `${merchantContext.apiKeys.testKeyCount} test / ${merchantContext.apiKeys.liveKeyCount} live`
                  : "Support will show test/live key presence here."}
              </div>
            </div>

            <div className={cn(lightProductInsetPanelClass, "p-4")}>
              <div className="text-sm font-semibold text-[#0a2540]">
                {merchantContext?.onboarding.status || "Unknown"} onboarding
              </div>
              <div className="mt-2 text-sm text-[#425466]">
                {merchantContext?.onboarding.detail || "Onboarding status will appear after context loads."}
              </div>
            </div>
          </div>
        </div>

        <div className={cn(lightProductPanelClass, "p-5")}>
          <div className="text-xs uppercase tracking-[0.22em] text-[#6b7c93]">Recent issues</div>
          <div className="mt-4 space-y-3">
            {merchantContext?.payments.recentFailures.length ? (
              merchantContext.payments.recentFailures.map((failure) => (
                <div key={failure.reference} className={cn(lightProductInsetPanelClass, "p-4")}>
                  <div className="text-sm font-semibold text-[#0a2540]">{failure.reference}</div>
                  <div className="mt-2 text-sm text-[#425466]">
                    {failure.status} on {formatDateTime(failure.updatedAt)}
                    {failure.gateway ? ` via ${failure.gateway}` : ""}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-sm text-[#6b7c93]">
                No recent failed or cancelled payments are in the current support snapshot.
              </div>
            )}
          </div>
        </div>

        <div className={cn(lightProductPanelClass, "p-5")}>
          <div className="text-xs uppercase tracking-[0.22em] text-[#6b7c93]">Payouts & account checks</div>
          <div className="mt-4 grid gap-3">
            <div className={cn(lightProductInsetPanelClass, "p-4")}>
              <div className="text-sm font-semibold text-[#0a2540]">
                {merchantContext
                  ? `${merchantContext.payouts.pendingCount} pending / ${merchantContext.payouts.failedCount} failed payouts`
                  : "Payout state unavailable"}
              </div>
              <div className="mt-2 text-sm text-[#425466]">
                {merchantContext?.payouts.recent[0]
                  ? `Latest payout: ${merchantContext.payouts.recent[0].reference} on ${formatDateTime(
                      merchantContext.payouts.recent[0].createdAt,
                    )}.`
                  : "No recent payout activity is in the current snapshot."}
              </div>
            </div>

            <div className={cn(lightProductInsetPanelClass, "p-4")}>
              <div className="text-sm font-semibold text-[#0a2540]">
                {merchantContext?.kyc.status || "UNAVAILABLE"} KYC visibility
              </div>
              <div className="mt-2 text-sm text-[#425466]">
                {merchantContext?.kyc.detail ||
                  "KYC progress will appear here when the merchant schema starts tracking it."}
              </div>
            </div>
          </div>
        </div>

        <div className={cn(lightProductPanelClass, "p-5")}>
          <div className="text-xs uppercase tracking-[0.22em] text-[#6b7c93]">Human support handoff</div>
          <div className="mt-3 text-sm leading-7 text-[#425466]">
            Sensitive or unresolved issues should be escalated to the official Stackaura support
            inbox:
          </div>
          <div className="mt-4 text-lg font-semibold text-[#0a2540]">
            {merchantContext?.supportInboxEmail || "wesupport@stackaura.co.za"}
          </div>
          <div className="mt-3 text-sm text-[#425466]">
            Billing issues stay separate at billing@stackaura.co.za, and general inquiries stay
            separate at info@stackaura.co.za.
          </div>
        </div>
        </aside>
      </details>
    </section>
  );
}
