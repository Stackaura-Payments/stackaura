"use client";

import Link from "next/link";
import "../dashboard/console.css";
import { useEffect, useMemo, useState } from "react";
import { BrandLockup, PublicHeader, PublicFooter } from "../components/stackaura-ui";
import { usePathname } from "next/navigation";
import { Check, Copy, ExternalLink, Link2, LockKeyhole } from "lucide-react";

type CreatePaymentResponse = {
  id: string;
  reference: string;
  amountCents: number;
  currency: string;
  status: string;
  checkoutUrl: string;
  redirectUrl?: string | null;
  customerEmail?: string | null;
  description?: string | null;
};

type ConnectedGatewayValue = "OZOW" | "YOCO" | "PAYSTACK";

type GatewayOption = {
  value: ConnectedGatewayValue;
  label: string;
  endpoint: "ozow" | "yoco" | "paystack";
};

const GATEWAY_CONNECTION_CATALOG: GatewayOption[] = [
  { value: "OZOW", label: "Ozow", endpoint: "ozow" },
  { value: "YOCO", label: "Yoco", endpoint: "yoco" },
  { value: "PAYSTACK", label: "Paystack", endpoint: "paystack" },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseBooleanLike(value: unknown) {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }

  return null;
}

function pickBoolean(data: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const parsed = parseBooleanLike(data[key]);
    if (parsed !== null) return parsed;
  }

  return null;
}

function pickString(data: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = data[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
}

function parseGatewayConnected(endpoint: GatewayOption["endpoint"], payload: unknown) {
  const record = isRecord(payload)
    ? isRecord(payload.data)
      ? payload.data
      : payload
    : {};

  const connected = pickBoolean(record, [
    "connected",
    "configured",
    endpoint === "ozow"
      ? "ozowConfigured"
      : endpoint === "yoco"
        ? "yocoConfigured"
        : "paystackConfigured",
  ]);

  if (connected !== null) {
    return connected;
  }

  if (endpoint === "ozow") {
    const hasApiKey =
      pickBoolean(record, ["hasApiKey", "ozowApiKeyConfigured"]) ?? false;
    const hasPrivateKey =
      pickBoolean(record, ["hasPrivateKey", "ozowPrivateKeyConfigured"]) ?? false;
    const siteCode = pickString(record, ["siteCodeMasked", "siteCode", "ozowSiteCode"]);
    return Boolean(siteCode && hasApiKey && hasPrivateKey);
  }

  if (endpoint === "yoco") {
    return Boolean(
      (pickBoolean(record, ["hasPublicKey"]) ?? false) &&
        (pickBoolean(record, ["hasSecretKey"]) ?? false)
    );
  }

  return Boolean(pickBoolean(record, ["hasSecretKey"]) ?? false);
}

function centsToAmountString(amountCents: number) {
  return (amountCents / 100).toFixed(2);
}

export default function PaymentLinksPage() {
  const pathname = usePathname();
  const inDashboard = pathname.startsWith("/dashboard");
  const [amount, setAmount] = useState("25.00");
  const [currency, setCurrency] = useState("ZAR");
  const [customerEmail, setCustomerEmail] = useState("");
  const [description, setDescription] = useState("Stackaura payment link");
  const [activeMerchantId, setActiveMerchantId] = useState<string | null>(null);
  const [loadingMerchantContext, setLoadingMerchantContext] = useState(true);
  const [connectedGateways, setConnectedGateways] = useState<GatewayOption[]>([]);
  const [loadingGateways, setLoadingGateways] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CreatePaymentResponse | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const amountCents = useMemo(() => {
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) return 0;
    return Math.round(numeric * 100);
  }, [amount]);

  const shareMessage = useMemo(() => {
    if (!result?.checkoutUrl) return "";
    return `Pay ${result.currency} ${centsToAmountString(result.amountCents)} via Stackaura: ${result.checkoutUrl}`;
  }, [result]);

  const whatsappHref = useMemo(() => {
    if (!shareMessage) return "#";
    return `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
  }, [shareMessage]);

  const emailHref = useMemo(() => {
    if (!result?.checkoutUrl) return "#";
    const subject = encodeURIComponent("Complete your payment");
    const body = encodeURIComponent(
      `${result.description || "Please complete your payment"}\n\n${shareMessage}`
    );
    return `mailto:?subject=${subject}&body=${body}`;
  }, [result, shareMessage]);

  const hasConnectedOzow = connectedGateways.some((option) => option.value === "OZOW");
  const hasConnectedYoco = connectedGateways.some((option) => option.value === "YOCO");
  const hasConnectedPaystack = connectedGateways.some((option) => option.value === "PAYSTACK");
  const autoRoutingPreference = hasConnectedOzow ? "BANK_EFT" : undefined;
  const autoRoutingOrder = useMemo(() => {
    if (hasConnectedOzow) {
      return [
        "Ozow",
        ...(hasConnectedYoco ? ["Yoco"] : []),
        ...(hasConnectedPaystack ? ["Paystack"] : []),
      ];
    }

    return [
      ...(hasConnectedPaystack ? ["Paystack"] : []),
      ...(hasConnectedYoco ? ["Yoco"] : []),
    ];
  }, [hasConnectedOzow, hasConnectedPaystack, hasConnectedYoco]);
  const canCreate =
    loading || loadingMerchantContext || loadingGateways
      ? false
      : amountCents > 0 &&
        Boolean(activeMerchantId) &&
        connectedGateways.length > 0;

  useEffect(() => {
    let cancelled = false;

    async function loadActiveMerchant() {
      try {
        const response = await fetch("/api/active-merchant", {
          credentials: "include",
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("We couldn't load your selected merchant workspace.");
        }

        const data: unknown = await response.json();
        const merchantId =
          typeof data === "object" &&
          data !== null &&
          "merchantId" in data &&
          typeof data.merchantId === "string" &&
          data.merchantId.trim()
            ? data.merchantId.trim()
            : null;

        if (!cancelled) {
          setActiveMerchantId(merchantId);
        }
      } catch {
        if (!cancelled) {
          setActiveMerchantId(null);
        }
      } finally {
        if (!cancelled) {
          setLoadingMerchantContext(false);
        }
      }
    }

    void loadActiveMerchant();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadConnectedGateways() {
      if (!activeMerchantId) {
        setConnectedGateways([]);
        setLoadingGateways(false);
        return;
      }

      setLoadingGateways(true);

      try {
        const results = await Promise.allSettled(
          GATEWAY_CONNECTION_CATALOG.map(async (option) => {
            const response = await fetch(
              `/api/proxy/v1/merchants/${activeMerchantId}/gateways/${option.endpoint}`,
              {
                credentials: "include",
                cache: "no-store",
              }
            );

            if (!response.ok) {
              return null;
            }

            const payload: unknown = await response.json().catch(() => null);
            return parseGatewayConnected(option.endpoint, payload) ? option : null;
          })
        );

        if (cancelled) return;

        const next = results.flatMap((result) =>
          result.status === "fulfilled" && result.value ? [result.value] : []
        );

        setConnectedGateways(next);
      } catch {
        if (cancelled) return;
        setConnectedGateways([]);
      } finally {
        if (!cancelled) {
          setLoadingGateways(false);
        }
      }
    }

    void loadConnectedGateways();

    return () => {
      cancelled = true;
    };
  }, [activeMerchantId]);

  async function copyValue(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      setCopied(null);
      setError("Could not copy. Select and copy the link below.");
    }
  }

  async function createLink(e: React.FormEvent) {
    e.preventDefault();

    if (!activeMerchantId) {
      setError("Select a merchant workspace first.");
      return;
    }

    if (connectedGateways.length === 0) {
      setError("Connect a gateway first");
      return;
    }

    if (!canCreate) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      const response = await fetch("/api/payments", {
        method: "POST",
        credentials: "include",
        headers,
        body: JSON.stringify({
          amountCents,
          currency,
          customerEmail: customerEmail || undefined,
          description,
          gateway: "AUTO",
          paymentMethodPreference: autoRoutingPreference,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          typeof data === "object" &&
            data !== null &&
            "message" in data &&
            typeof data.message === "string"
            ? data.message
            : "We couldn't create the payment link."
        );
      }

      setResult(data as CreatePaymentResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't create the payment link.");
    } finally {
      setLoading(false);
    }
  }

  const noConnectedGateways =
    Boolean(activeMerchantId) && !loadingGateways && connectedGateways.length === 0;

  const setupMessage = loadingMerchantContext || loadingGateways
    ? "Checking your payment settings…"
    : !activeMerchantId ? "Select a merchant workspace to create a link."
    : noConnectedGateways ? "Connect a gateway to start accepting payments."
    : "Uses your saved payment settings.";
  const previewAmount = result?.amountCents ?? amountCents;
  const previewCurrency = result?.currency ?? currency;
  const previewDescription = result ? result.description : description;
  const formattedAmount = new Intl.NumberFormat("en-ZA", {
    style: "currency", currency: previewCurrency,
  }).format(previewAmount / 100);

  return (
    <div className="merchant-console min-h-screen">
      {!inDashboard && <PublicHeader />}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <header className="mb-7">
          <h1 className="text-3xl font-semibold tracking-tight">Payment Links</h1>
          <p className="console-muted mt-2">Create a link, preview it, and share it with your customer.</p>
        </header>
        <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="console-panel min-w-0 p-5 sm:p-8" aria-labelledby="create-heading">
            <div className="mb-7 flex items-center gap-3">
              <Link2 aria-hidden="true" className="h-5 w-5" />
              <h2 id="create-heading" className="text-xl font-semibold">{result ? "Your link is ready" : "Create a payment link"}</h2>
            </div>
            {result ? (
              <div className="space-y-5">
                <p role="status" className="flex items-center gap-2 text-sm"><Check className="h-4 w-4" aria-hidden="true" /> Link created. Share it to collect payment.</p>
                <label className="grid gap-2 text-sm font-medium">Payment link
                  <input className="console-input w-full min-w-0" readOnly value={result.checkoutUrl} onFocus={(e) => e.target.select()} />
                </label>
                <div className="flex flex-wrap gap-3">
                  <button type="button" className="console-button console-button-primary" onClick={() => copyValue(result.checkoutUrl, "checkout")}><Copy className="h-4 w-4" aria-hidden="true" />{copied === "checkout" ? "Copied" : "Copy link"}</button>
                  <a className="console-button console-button-secondary" href={result.checkoutUrl} target="_blank" rel="noreferrer">Open checkout <ExternalLink className="h-4 w-4" aria-hidden="true" /></a>
                </div>
                <div className="border-t border-current/15 pt-5">
                  <p className="console-muted mb-3 text-sm">Share with your customer</p>
                  <div className="flex flex-wrap gap-2">
                    <a className="console-button console-button-secondary" href={whatsappHref} target="_blank" rel="noreferrer">WhatsApp</a>
                    <a className="console-button console-button-secondary" href={emailHref}>Email</a>
                    <button className="console-button console-button-secondary" type="button" onClick={() => copyValue(shareMessage, "instagram")}>{copied === "instagram" ? "Message copied" : "Copy for Instagram"}</button>
                  </div>
                </div>
                <button type="button" className="console-button console-button-secondary w-full" onClick={() => { setResult(null); setCopied(null); setError(null); }}>Create another link</button>
              </div>
            ) : (
              <form onSubmit={createLink}>
                <fieldset disabled={loading} className="grid min-w-0 gap-5 disabled:opacity-70">
                  <div className="grid grid-cols-[minmax(0,1fr)_100px] gap-3 sm:grid-cols-[minmax(0,1fr)_120px]">
                    <label className="grid min-w-0 gap-2 text-sm font-medium">Amount
                      <input className="console-input w-full min-w-0" type="number" inputMode="decimal" min="0.01" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
                    </label>
                    <label className="grid min-w-0 gap-2 text-sm font-medium">Currency
                      <select className="console-input w-full min-w-0" value={currency} onChange={(e) => setCurrency(e.target.value)}><option value="ZAR">ZAR</option><option value="USD">USD</option><option value="EUR">EUR</option></select>
                    </label>
                  </div>
                  <label className="grid gap-2 text-sm font-medium">Description
                    <input className="console-input w-full" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Order payment" maxLength={500} />
                  </label>
                  <label className="grid gap-2 text-sm font-medium">Customer email (optional)
                    <input className="console-input w-full" type="email" autoComplete="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} placeholder="customer@example.com" />
                  </label>
                  <details className="border-y border-current/15 py-4">
                    <summary className="cursor-pointer text-sm font-medium">Payment settings</summary>
                    <p className="console-muted mt-3 text-sm">{connectedGateways.length ? `Automatic routing: ${autoRoutingOrder.join(" → ")}.` : setupMessage}</p>
                    <Link href="/dashboard/gateways" className="mt-3 inline-block text-sm underline underline-offset-4">Manage gateways</Link>
                  </details>
                  <button type="submit" disabled={!canCreate} className="console-button console-button-primary w-full disabled:cursor-not-allowed disabled:opacity-50">{loading ? "Creating link…" : "Create link"}</button>
                </fieldset>
                <p className="console-muted mt-3 text-center text-sm" role="status">{setupMessage}</p>
                {noConnectedGateways && <Link href="/dashboard/gateways" className="mt-3 block text-center text-sm underline">Connect a gateway</Link>}
              </form>
            )}
            {error && <p role="alert" className="mt-4 rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm">{error}</p>}
            <span className="sr-only" role="status">{copied ? "Copied to clipboard" : ""}</span>
          </section>
          <aside className="console-panel min-w-0 p-5 sm:p-8 lg:sticky lg:top-6" aria-labelledby="preview-heading">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2"><h2 id="preview-heading" className="text-lg font-semibold">Customer preview</h2><span className="console-status console-status-muted">{result ? "Created link" : "Preview"}</span></div>
            <div className="mx-auto max-w-sm overflow-hidden rounded-2xl border border-[#dae4df] bg-[#fafcf9] p-6 text-[#102d2c] shadow-sm sm:p-8">
              <BrandLockup compact showTagline={false} />
              <div className="my-7 border-t border-[#dce6df]" />
              <p className="break-words text-sm text-[#526961]">{previewDescription || "Payment description"}</p>
              <p className="mt-3 break-words text-3xl font-semibold tracking-tight sm:text-4xl">{formattedAmount}</p>
              <div className="mt-8 rounded-xl bg-[#c7f575] px-4 py-3 text-center font-semibold text-[#102d2c]" aria-label="Example pay button, preview only">Pay {formattedAmount}</div>
              <p className="mt-4 flex items-center justify-center gap-2 text-xs text-[#526961]"><LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />Hosted checkout by StackAura</p>
            </div>
            <p className="console-muted mx-auto mt-4 max-w-sm text-center text-xs leading-5">Illustrative preview. Payment options appear at checkout.</p>
          </aside>
        </div>
      </main>
      {!inDashboard && <PublicFooter />}
    </div>
  );
}
