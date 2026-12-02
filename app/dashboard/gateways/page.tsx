"use client";

import { useEffect, useRef, useState } from "react";
import {
  cn,
  lightProductCompactGhostButtonClass,
  lightProductCompactPrimaryButtonClass,
  lightProductHeroClass,
  lightProductInsetPanelClass,
  lightProductInputClass,
  lightProductMutedTextClass,
  lightProductPanelClass,
  lightProductSectionEyebrowClass,
  lightProductStatusPillClass,
} from "../console-ui";

type ReadbackStatus = "loading" | "available" | "error";

type OzowConnectionState = {
  connected: boolean;
  siteCodeMasked: string | null;
  hasApiKey: boolean;
  hasPrivateKey: boolean;
  testMode: boolean;
  updatedAt: string | null;
};

type OzowFormState = {
  siteCode: string;
  apiKey: string;
  privateKey: string;
  testMode: boolean;
};

type YocoConnectionState = {
  connected: boolean;
  hasPublicKey: boolean;
  hasSecretKey: boolean;
  testMode: boolean;
  updatedAt: string | null;
};

type YocoFormState = {
  publicKey: string;
  secretKey: string;
  testMode: boolean;
};

type PaystackConnectionState = {
  connected: boolean;
  hasSecretKey: boolean;
  secretKeyMasked: string | null;
  testMode: boolean;
  mode: "test" | "live";
  lastSuccessfulPayment: {
    reference: string;
    amountCents: number;
    currency: string;
    paidAt: string;
  } | null;
  lastWebhookReceived: {
    reference: string | null;
    eventType: string | null;
    providerStatus: string | null;
    receivedAt: string;
  } | null;
  updatedAt: string | null;
};

type PaystackFormState = {
  secretKey: string;
  testMode: boolean;
};

type PaystackValidationState = {
  status: "idle" | "loading" | "success" | "error";
  message: string | null;
  verifiedAt: string | null;
  paymentSessionTimeout: number | null;
};

type PaystackErrorAction = "load" | "save" | "test";

type PaystackPanelIntent = "connect" | "manage" | "rotate";

type PresenceTone = "success" | "warning" | "muted" | "violet";

const emptyConnection: OzowConnectionState = {
  connected: false,
  siteCodeMasked: null,
  hasApiKey: false,
  hasPrivateKey: false,
  testMode: false,
  updatedAt: null,
};

const emptyYocoConnection: YocoConnectionState = {
  connected: false,
  hasPublicKey: false,
  hasSecretKey: false,
  testMode: false,
  updatedAt: null,
};

const emptyPaystackConnection: PaystackConnectionState = {
  connected: false,
  hasSecretKey: false,
  secretKeyMasked: null,
  testMode: false,
  mode: "live",
  lastSuccessfulPayment: null,
  lastWebhookReceived: null,
  updatedAt: null,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
}

function extractResponseErrorMessage(rawText: string) {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (isRecord(parsed)) {
      return (
        pickString(parsed, ["message", "error"]) ??
        (isRecord(parsed.data) ? pickString(parsed.data, ["message", "error"]) : null) ??
        trimmed
      );
    }
  } catch {
    return trimmed;
  }

  return trimmed;
}

function mapPaystackUiError(args: {
  status?: number;
  rawMessage?: string | null;
  fallback: string;
}) {
  const normalized = (args.rawMessage ?? "").trim().toLowerCase();

  if (args.status === 404) {
    return "Connection test failed. Try again.";
  }

  if (normalized.includes("invalid key") || normalized.includes("invalid paystack configuration")) {
    return "Invalid secret key";
  }

  if (
    normalized.includes("secret key does not match") ||
    normalized.includes("secretkey is required") ||
    normalized.includes("secret key is required")
  ) {
    return "Invalid secret key";
  }

  if (
    normalized.includes("failed to fetch") ||
    normalized.includes("networkerror") ||
    normalized.includes("load failed") ||
    normalized.includes("fetch")
  ) {
    return "Unable to reach provider";
  }

  if (normalized.includes("merchant access denied")) {
    return "You don’t have access to manage this merchant’s Paystack connection.";
  }

  if (normalized.includes("session") && normalized.includes("expired")) {
    return "Your session expired. Sign in again and retry.";
  }

  return args.fallback;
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

function parseBooleanLike(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  if (typeof value !== "string") return null;

  const normalized = value.trim().toLowerCase();
  if (["true", "1", "yes", "test", "sandbox"].includes(normalized)) return true;
  if (["false", "0", "no", "live", "production"].includes(normalized)) return false;
  return null;
}

function pickBoolean(data: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const parsed = parseBooleanLike(data[key]);
    if (parsed !== null) return parsed;
  }

  return null;
}

function pickNumber(data: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = data[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return null;
}

function formatTimestamp(value: string | null) {
  if (!value) return "No backend timestamp yet";

  try {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleString();
    }
  } catch {
    return value;
  }

  return value;
}

function parseConnectionPayload(payload: unknown): OzowConnectionState {
  const record = isRecord(payload)
    ? isRecord(payload.data)
      ? payload.data
      : payload
    : {};

  const hasApiKey =
    pickBoolean(record, ["hasApiKey", "ozowApiKeyConfigured"]) ?? false;
  const hasPrivateKey =
    pickBoolean(record, ["hasPrivateKey", "ozowPrivateKeyConfigured"]) ?? false;
  const siteCodeMasked = pickString(record, [
    "siteCodeMasked",
    "siteCode",
    "ozowSiteCode",
  ]);
  const connected =
    pickBoolean(record, ["connected", "configured", "ozowConfigured"]) ??
    Boolean(siteCodeMasked && hasApiKey && hasPrivateKey);

  return {
    connected,
    siteCodeMasked,
    hasApiKey,
    hasPrivateKey,
    testMode: pickBoolean(record, ["testMode", "ozowTestMode"]) ?? false,
    updatedAt: pickString(record, ["updatedAt", "lastUpdatedAt"]),
  };
}

function parseYocoConnectionPayload(payload: unknown): YocoConnectionState {
  const record = isRecord(payload)
    ? isRecord(payload.data)
      ? payload.data
      : payload
    : {};

  const hasPublicKey = pickBoolean(record, ["hasPublicKey"]) ?? false;
  const hasSecretKey = pickBoolean(record, ["hasSecretKey"]) ?? false;
  const connected =
    pickBoolean(record, ["connected", "configured", "yocoConfigured"]) ??
    (hasPublicKey && hasSecretKey);

  return {
    connected,
    hasPublicKey,
    hasSecretKey,
    testMode: pickBoolean(record, ["testMode"]) ?? false,
    updatedAt: pickString(record, ["updatedAt", "lastUpdatedAt"]),
  };
}

function parsePaystackConnectionPayload(payload: unknown): PaystackConnectionState {
  const record = isRecord(payload)
    ? isRecord(payload.data)
      ? payload.data
      : payload
    : {};
  const lastSuccessfulPayment = isRecord(record.lastSuccessfulPayment)
    ? {
        reference: pickString(record.lastSuccessfulPayment, ["reference"]) ?? "Unknown reference",
        amountCents: pickNumber(record.lastSuccessfulPayment, ["amountCents"]) ?? 0,
        currency: pickString(record.lastSuccessfulPayment, ["currency"]) ?? "ZAR",
        paidAt: pickString(record.lastSuccessfulPayment, ["paidAt"]) ?? "",
      }
    : null;
  const lastWebhookReceived = isRecord(record.lastWebhookReceived)
    ? {
        reference: pickString(record.lastWebhookReceived, ["reference"]),
        eventType: pickString(record.lastWebhookReceived, ["eventType"]),
        providerStatus: pickString(record.lastWebhookReceived, ["providerStatus"]),
        receivedAt:
          pickString(record.lastWebhookReceived, ["receivedAt"]) ??
          pickString(record.lastWebhookReceived, ["checkedAt"]) ??
          "",
      }
    : null;

  const hasSecretKey = pickBoolean(record, ["hasSecretKey"]) ?? false;
  const connected =
    pickBoolean(record, ["connected", "configured", "paystackConfigured"]) ??
    hasSecretKey;
  const testMode = pickBoolean(record, ["testMode"]) ?? false;

  return {
    connected,
    hasSecretKey,
    secretKeyMasked: pickString(record, ["secretKeyMasked", "maskedSecretKey"]),
    testMode,
    mode:
      (pickString(record, ["mode"])?.toLowerCase() === "test" ? "test" : null) ??
      (testMode ? "test" : "live"),
    lastSuccessfulPayment:
      lastSuccessfulPayment && lastSuccessfulPayment.paidAt ? lastSuccessfulPayment : null,
    lastWebhookReceived:
      lastWebhookReceived && lastWebhookReceived.receivedAt ? lastWebhookReceived : null,
    updatedAt: pickString(record, ["updatedAt", "lastUpdatedAt"]),
  };
}

function detectPaystackModeFromSecretKey(secretKey: string) {
  const normalized = secretKey.trim();
  if (!normalized) return null;
  if (normalized.startsWith("sk_test_")) return true;
  if (normalized.startsWith("sk_live_")) return false;
  return null;
}

function formatCurrencyAmount(amountCents: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-ZA", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
    }).format(amountCents / 100);
  } catch {
    return `${currency} ${(amountCents / 100).toFixed(2)}`;
  }
}

function formatRelativeVerificationTimestamp(value: string | null) {
  if (!value) {
    return "Not verified yet";
  }

  try {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }

    const deltaSeconds = Math.round((date.getTime() - Date.now()) / 1000);
    const absoluteSeconds = Math.abs(deltaSeconds);

    if (absoluteSeconds < 90) {
      return "Just now";
    }

    const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

    if (absoluteSeconds < 3600) {
      return formatter.format(Math.round(deltaSeconds / 60), "minute");
    }

    if (absoluteSeconds < 86400) {
      return formatter.format(Math.round(deltaSeconds / 3600), "hour");
    }

    if (absoluteSeconds < 604800) {
      return formatter.format(Math.round(deltaSeconds / 86400), "day");
    }
  } catch {
    return value;
  }

  return formatTimestamp(value);
}

function PresenceBadge({
  label,
  value,
  tone,
  statusLabel,
}: {
  label: string;
  value: string;
  tone: PresenceTone;
  statusLabel?: string;
}) {
  return (
    <div className={cn(lightProductInsetPanelClass, "p-4")}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-[#6b7c93]">{label}</div>
          <div className="mt-2 text-sm font-medium text-[#0a2540]">{value}</div>
        </div>
        <span className={lightProductStatusPillClass(tone)}>
          {statusLabel ??
            (tone === "success"
              ? "Saved"
              : tone === "warning"
                ? "Pending"
                : tone === "violet"
                  ? "Active"
                  : "Missing")}
        </span>
      </div>
    </div>
  );
}

function OperationalDetail({
  label,
  title,
  detail,
  tone = "muted",
}: {
  label: string;
  title: string;
  detail: string;
  tone?: PresenceTone;
}) {
  return (
    <div className={cn(lightProductInsetPanelClass, "p-4")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs uppercase tracking-[0.2em] text-[#6b7c93]">{label}</div>
          <div className="mt-2 text-sm font-semibold text-[#0a2540]">{title}</div>
          <div className="mt-2 text-sm text-[#425466]">{detail}</div>
        </div>
        <span className={lightProductStatusPillClass(tone)}>
          {tone === "success"
            ? "Available"
            : tone === "warning"
              ? "Attention"
              : tone === "violet"
                ? "Test"
                : "Waiting"}
        </span>
      </div>
    </div>
  );
}

function PaystackErrorState({
  message,
  onRetry,
  retryLabel = "Try again",
}: {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div className="rounded-[24px] border border-rose-300/70 bg-rose-50/90 p-4 text-sm text-rose-700">
      <div className="font-medium">Action needed</div>
      <div className="mt-2">{message}</div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex items-center rounded-xl border border-rose-300/70 bg-white px-3 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
        >
          {retryLabel}
        </button>
      ) : null}
    </div>
  );
}

function SpinnerIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-4 w-4 animate-spin motion-reduce:animate-none"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M10 3a7 7 0 0 1 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function GatewayConnectionsPage() {
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [form, setForm] = useState<OzowFormState>({
    siteCode: "",
    apiKey: "",
    privateKey: "",
    testMode: true,
  });
  const [yocoForm, setYocoForm] = useState<YocoFormState>({
    publicKey: "",
    secretKey: "",
    testMode: true,
  });
  const [paystackForm, setPaystackForm] = useState<PaystackFormState>({
    secretKey: "",
    testMode: true,
  });
  const [connection, setConnection] = useState<OzowConnectionState>(emptyConnection);
  const [yocoConnection, setYocoConnection] = useState<YocoConnectionState>(emptyYocoConnection);
  const [paystackConnection, setPaystackConnection] =
    useState<PaystackConnectionState>(emptyPaystackConnection);
  const [readbackStatus, setReadbackStatus] = useState<ReadbackStatus>("loading");
  const [yocoReadbackStatus, setYocoReadbackStatus] = useState<ReadbackStatus>("loading");
  const [paystackReadbackStatus, setPaystackReadbackStatus] = useState<ReadbackStatus>("loading");
  const [loadingMerchant, setLoadingMerchant] = useState(true);
  const [saving, setSaving] = useState(false);
  const [yocoSaving, setYocoSaving] = useState(false);
  const [paystackSaving, setPaystackSaving] = useState(false);
  const [paystackTesting, setPaystackTesting] = useState(false);
  const [paystackPanelIntent, setPaystackPanelIntent] = useState<PaystackPanelIntent | null>(null);
  const [paystackValidation, setPaystackValidation] = useState<PaystackValidationState>({
    status: "idle",
    message: null,
    verifiedAt: null,
    paymentSessionTimeout: null,
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [yocoError, setYocoError] = useState<string | null>(null);
  const [yocoSuccess, setYocoSuccess] = useState<string | null>(null);
  const [paystackError, setPaystackError] = useState<string | null>(null);
  const [paystackSuccess, setPaystackSuccess] = useState<string | null>(null);
  const [paystackSuccessVisible, setPaystackSuccessVisible] = useState(false);
  const [paystackErrorAction, setPaystackErrorAction] = useState<PaystackErrorAction | null>(null);

  const hasActiveMerchant = Boolean(merchantId);
  const canSave =
    Boolean(merchantId) &&
    Boolean(form.siteCode.trim()) &&
    Boolean(form.apiKey.trim()) &&
    Boolean(form.privateKey.trim());
  const yocoCanSave =
    Boolean(merchantId) &&
    Boolean(yocoForm.publicKey.trim()) &&
    Boolean(yocoForm.secretKey.trim());
  const paystackDetectedMode = detectPaystackModeFromSecretKey(paystackForm.secretKey);
  const paystackModeMismatch =
    paystackDetectedMode !== null && paystackDetectedMode !== paystackForm.testMode;
  const paystackCanSave =
    Boolean(merchantId) && Boolean(paystackForm.secretKey.trim()) && !paystackModeMismatch;
  const paystackPanelOpen = paystackPanelIntent !== null;
  const paystackValidationStorageKey = merchantId
    ? `stackaura:paystack-validation:${merchantId}`
    : null;
  const paystackConnectionStateLabel =
    paystackValidation.status === "loading"
      ? "Testing"
      : paystackValidation.status === "error"
        ? "Retry needed"
        : paystackValidation.status === "success" || paystackConnection.connected
          ? "Connected"
          : "Not connected";
  const paystackConnectionTone: PresenceTone =
    paystackValidation.status === "loading"
      ? "violet"
      : paystackValidation.status === "error"
        ? "warning"
        : paystackValidation.status === "success" || paystackConnection.connected
          ? "success"
          : "muted";

  async function fetchActiveMerchant() {
    const res = await fetch("/api/active-merchant", {
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) throw new Error("We couldn't load your selected merchant workspace.");

    const data: unknown = await res.json();
    if (!isRecord(data) || typeof data.merchantId !== "string" || !data.merchantId.trim()) {
      throw new Error("Select a merchant workspace to manage gateway connections.");
    }

    const resolvedMerchantId = data.merchantId.trim();
    setMerchantId(resolvedMerchantId);
    return resolvedMerchantId;
  }

  async function loadConnection(mid?: string) {
    const resolvedMerchantId = mid ?? merchantId ?? (await fetchActiveMerchant());

    setReadbackStatus("loading");
    setError(null);

    try {
      const res = await fetch(`/api/proxy/v1/merchants/${resolvedMerchantId}/gateways/ozow`, {
        credentials: "include",
        cache: "no-store",
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(text || "We couldn't load the Ozow connection.");
      }

      const payload: unknown = await res.json();
      const parsed = parseConnectionPayload(payload);
      setConnection(parsed);
      setReadbackStatus("available");
      setForm((current) => ({ ...current, testMode: parsed.testMode }));
      return parsed;
    } catch (loadError: unknown) {
      setReadbackStatus("error");
      throw loadError;
    }
  }

  async function refreshConnection() {
    try {
      await loadConnection();
    } catch (loadError: unknown) {
      setError(getErrorMessage(loadError, "We couldn't load the Ozow connection."));
    }
  }

  async function loadYocoConnection(mid?: string) {
    const resolvedMerchantId = mid ?? merchantId ?? (await fetchActiveMerchant());

    setYocoReadbackStatus("loading");
    setYocoError(null);

    try {
      const res = await fetch(`/api/proxy/v1/merchants/${resolvedMerchantId}/gateways/yoco`, {
        credentials: "include",
        cache: "no-store",
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(text || "We couldn't load the Yoco connection.");
      }

      const payload: unknown = await res.json();
      const parsed = parseYocoConnectionPayload(payload);
      setYocoConnection(parsed);
      setYocoReadbackStatus("available");
      setYocoForm((current) => ({ ...current, testMode: parsed.testMode }));
      return parsed;
    } catch (loadError: unknown) {
      setYocoReadbackStatus("error");
      throw loadError;
    }
  }

  async function refreshYocoConnection() {
    try {
      await loadYocoConnection();
    } catch (loadError: unknown) {
      setYocoError(getErrorMessage(loadError, "We couldn't load the Yoco connection."));
    }
  }

  async function loadPaystackConnection(mid?: string) {
    const resolvedMerchantId = mid ?? merchantId ?? (await fetchActiveMerchant());

    setPaystackReadbackStatus("loading");
    setPaystackError(null);
    setPaystackErrorAction(null);

    try {
      const res = await fetch(`/api/proxy/v1/merchants/${resolvedMerchantId}/gateways/paystack`, {
        credentials: "include",
        cache: "no-store",
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        const rawMessage = extractResponseErrorMessage(text);
        const userMessage = mapPaystackUiError({
          status: res.status,
          rawMessage,
          fallback: "We couldn’t load the Paystack connection right now.",
        });
        console.error("Paystack load connection failed", {
          status: res.status,
          rawMessage,
          merchantId: resolvedMerchantId,
        });
        throw new Error(userMessage);
      }

      const payload: unknown = await res.json();
      const parsed = parsePaystackConnectionPayload(payload);
      setPaystackConnection(parsed);
      setPaystackReadbackStatus("available");
      setPaystackForm((current) => ({ ...current, testMode: parsed.testMode }));
      if (!parsed.connected) {
        setPaystackValidation({
          status: "idle",
          message: null,
          verifiedAt: null,
          paymentSessionTimeout: null,
        });
      }
      return parsed;
    } catch (loadError: unknown) {
      setPaystackReadbackStatus("error");
      throw loadError;
    }
  }

  async function refreshPaystackConnection() {
    try {
      await loadPaystackConnection();
    } catch (loadError: unknown) {
      console.error("Paystack refresh connection failed", loadError);
      setPaystackError(
        getErrorMessage(loadError, "We couldn’t load the Paystack connection right now.")
      );
      setPaystackErrorAction("load");
    }
  }

  function openPaystackPanel(intent: PaystackPanelIntent) {
    setPaystackPanelIntent(intent);
    setPaystackError(null);
    setPaystackSuccess(null);
    setPaystackErrorAction(null);
    setPaystackForm((current) => ({
      ...current,
      secretKey: "",
      testMode: paystackConnection.connected ? paystackConnection.testMode : current.testMode,
    }));
  }

  function closePaystackPanel() {
    setPaystackPanelIntent(null);
  }

  async function testPaystackConnection(options?: { silentSuccess?: boolean }) {
    if (!merchantId) return false;

    setPaystackTesting(true);
    setPaystackError(null);
    setPaystackErrorAction(null);
    setPaystackSuccess(null);
    setPaystackValidation({
      status: "loading",
      message: "Testing connection…",
      verifiedAt: null,
      paymentSessionTimeout: null,
    });

    try {
      const res = await fetch(
        `/api/proxy/v1/merchants/${merchantId}/gateways/paystack/test-connection`,
        {
          method: "POST",
          credentials: "include",
          cache: "no-store",
        }
      );

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        const rawMessage = extractResponseErrorMessage(text);
        const userMessage = mapPaystackUiError({
          status: res.status,
          rawMessage,
          fallback: "Connection test failed. Try again.",
        });
        console.error("Paystack test connection failed", {
          status: res.status,
          rawMessage,
          merchantId,
        });
        throw new Error(userMessage);
      }

      const payload: unknown = await res.json();
      const record = isRecord(payload) ? (isRecord(payload.data) ? payload.data : payload) : {};
      const verifiedAt = pickString(record, ["verifiedAt"]) ?? new Date().toISOString();
      const message = "Connection verified successfully";
      const paymentSessionTimeout =
        pickNumber(record, ["paymentSessionTimeout", "payment_session_timeout"]) ?? null;

      setPaystackValidation({
        status: "success",
        message,
        verifiedAt,
        paymentSessionTimeout,
      });
      if (options?.silentSuccess) {
        setPaystackSuccess("Connection verified successfully");
      }
      return true;
    } catch (testError: unknown) {
      console.error("Paystack test connection error", testError);
      const message = getErrorMessage(testError, "Connection test failed. Try again.");
      setPaystackValidation({
        status: "error",
        message,
        verifiedAt: null,
        paymentSessionTimeout: null,
      });
      setPaystackError(message);
      setPaystackErrorAction("test");
      return false;
    } finally {
      setPaystackTesting(false);
    }
  }

  async function refreshAllConnections() {
    await Promise.allSettled([
      refreshConnection(),
      refreshYocoConnection(),
      refreshPaystackConnection(),
    ]);
  }

  async function saveConnection() {
    if (!merchantId) return;

    const siteCode = form.siteCode.trim();
    const apiKey = form.apiKey.trim();
    const privateKey = form.privateKey.trim();

    if (!siteCode || !apiKey || !privateKey) {
      setError("Site code, API key, and private key are required.");
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/proxy/v1/merchants/${merchantId}/gateways/ozow`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          siteCode,
          apiKey,
          privateKey,
          testMode: form.testMode,
        }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(text || "We couldn't save the Ozow connection.");
      }

      setForm((current) => ({
        siteCode: "",
        apiKey: "",
        privateKey: "",
        testMode: current.testMode,
      }));

      try {
        const refreshed = await loadConnection(merchantId);
        setForm({
          siteCode: "",
          apiKey: "",
          privateKey: "",
          testMode: refreshed.testMode,
        });
        setSuccess("Ozow connection saved and refreshed.");
      } catch (refreshError: unknown) {
        setSuccess("Ozow connection saved. We couldn't refresh the latest saved state right away.");
        setError(getErrorMessage(refreshError, "We couldn't refresh the Ozow connection."));
      }
    } catch (saveError: unknown) {
      setError(getErrorMessage(saveError, "We couldn't save the Ozow connection."));
    } finally {
      setSaving(false);
    }
  }

  async function saveYocoConnection() {
    if (!merchantId) return;

    const publicKey = yocoForm.publicKey.trim();
    const secretKey = yocoForm.secretKey.trim();

    if (!publicKey || !secretKey) {
      setYocoError("Public key and secret key are required.");
      return;
    }

    setYocoSaving(true);
    setYocoError(null);
    setYocoSuccess(null);

    try {
      const res = await fetch(`/api/proxy/v1/merchants/${merchantId}/gateways/yoco`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          publicKey,
          secretKey,
          testMode: yocoForm.testMode,
        }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(text || "We couldn't save the Yoco connection.");
      }

      setYocoForm((current) => ({
        publicKey: "",
        secretKey: "",
        testMode: current.testMode,
      }));

      try {
        const refreshed = await loadYocoConnection(merchantId);
        setYocoForm({
          publicKey: "",
          secretKey: "",
          testMode: refreshed.testMode,
        });
        setYocoSuccess("Yoco connection saved and refreshed.");
      } catch (refreshError: unknown) {
        setYocoSuccess("Yoco connection saved. We couldn't refresh the latest saved state right away.");
        setYocoError(getErrorMessage(refreshError, "We couldn't refresh the Yoco connection."));
      }
    } catch (saveError: unknown) {
      setYocoError(getErrorMessage(saveError, "We couldn't save the Yoco connection."));
    } finally {
      setYocoSaving(false);
    }
  }

  async function savePaystackConnection() {
    if (!merchantId) return;

    const secretKey = paystackForm.secretKey.trim();

    if (!secretKey) {
      setPaystackError("Secret key is required.");
      setPaystackErrorAction("save");
      return;
    }

    if (paystackModeMismatch) {
      setPaystackError("The Paystack key prefix does not match the selected mode.");
      setPaystackErrorAction("save");
      return;
    }

    setPaystackSaving(true);
    setPaystackError(null);
    setPaystackSuccess(null);
    setPaystackErrorAction(null);
    setPaystackValidation({
      status: "idle",
      message: null,
      verifiedAt: null,
      paymentSessionTimeout: null,
    });

    try {
      const res = await fetch(`/api/proxy/v1/merchants/${merchantId}/gateways/paystack`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          secretKey,
          testMode: paystackForm.testMode,
        }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        const rawMessage = extractResponseErrorMessage(text);
        const userMessage = mapPaystackUiError({
          status: res.status,
          rawMessage,
          fallback: "We couldn’t save the Paystack connection right now.",
        });
        console.error("Paystack save connection failed", {
          status: res.status,
          rawMessage,
          merchantId,
        });
        throw new Error(userMessage);
      }

      setPaystackForm((current) => ({
        secretKey: "",
        testMode: current.testMode,
      }));

      let refreshedConnection: PaystackConnectionState | null = null;
      try {
        const refreshed = await loadPaystackConnection(merchantId);
        refreshedConnection = refreshed;
        setPaystackForm({
          secretKey: "",
          testMode: refreshed.testMode,
        });
      } catch (refreshError: unknown) {
        console.error("Paystack refresh after save failed", refreshError);
        setPaystackError(
          getErrorMessage(refreshError, "We couldn’t refresh the Paystack connection right now.")
        );
        setPaystackErrorAction("load");
      }

      const verified = await testPaystackConnection({ silentSuccess: true });
      if (verified) {
        setPaystackSuccess(
          `Paystack connected. ${refreshedConnection?.testMode ? "Test" : "Live"} credentials verified just now.`
        );
        setPaystackPanelIntent("manage");
      }
    } catch (saveError: unknown) {
      console.error("Paystack save connection error", saveError);
      setPaystackError(
        getErrorMessage(saveError, "We couldn’t save the Paystack connection right now.")
      );
      setPaystackErrorAction("save");
    } finally {
      setPaystackSaving(false);
    }
  }

  useEffect(() => {
    const detectedMode = detectPaystackModeFromSecretKey(paystackForm.secretKey);
    if (detectedMode === null) {
      return;
    }

    setPaystackForm((current) =>
      current.testMode === detectedMode ? current : { ...current, testMode: detectedMode }
    );
  }, [paystackForm.secretKey]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setLoadingMerchant(true);
        const resolvedMerchantId = await fetchActiveMerchant();
        if (cancelled) return;

        await Promise.allSettled([
          loadConnection(resolvedMerchantId),
          loadYocoConnection(resolvedMerchantId),
          loadPaystackConnection(resolvedMerchantId),
        ]);
      } catch (loadError: unknown) {
        if (cancelled) return;

        setReadbackStatus("error");
        setError(getErrorMessage(loadError, "We couldn't load your gateway connections."));
      } finally {
        if (!cancelled) {
          setLoadingMerchant(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connectedCount =
    Number(connection.connected) +
    Number(yocoConnection.connected) +
    Number(paystackConnection.connected);
  const readbackLabel =
    readbackStatus === "available" &&
    yocoReadbackStatus === "available" &&
    paystackReadbackStatus === "available"
      ? "All rails synced"
      : readbackStatus === "error" ||
          yocoReadbackStatus === "error" ||
          paystackReadbackStatus === "error"
        ? "Readback issue"
        : "Checking state";

  const connectionLabel =
    connectedCount === 0
      ? "Setup needed"
      : `${connectedCount} rail${connectedCount === 1 ? "" : "s"} connected`;
  const readbackTone =
    readbackStatus === "available" &&
    yocoReadbackStatus === "available" &&
    paystackReadbackStatus === "available"
      ? "success"
      : readbackStatus === "error" ||
          yocoReadbackStatus === "error" ||
          paystackReadbackStatus === "error"
        ? "warning"
        : "muted";

  useEffect(() => {
    if (!paystackValidationStorageKey) return;
    if (!paystackConnection.connected) {
      try {
        window.localStorage.removeItem(paystackValidationStorageKey);
      } catch {
        // ignore localStorage failures
      }
      return;
    }

    if (paystackValidation.status !== "idle" || paystackValidation.verifiedAt) {
      return;
    }

    try {
      const raw = window.localStorage.getItem(paystackValidationStorageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { verifiedAt?: string };
      if (typeof parsed.verifiedAt !== "string" || !parsed.verifiedAt.trim()) return;
      const verifiedAt = parsed.verifiedAt;
      setPaystackValidation((current) =>
        current.status !== "idle" || current.verifiedAt
          ? current
          : {
              status: "success",
              message: "Connection verified successfully",
              verifiedAt,
              paymentSessionTimeout: null,
            }
      );
    } catch {
      // ignore localStorage failures
    }
  }, [
    paystackConnection.connected,
    paystackValidation.status,
    paystackValidation.verifiedAt,
    paystackValidationStorageKey,
  ]);

  useEffect(() => {
    if (!paystackValidationStorageKey) return;

    if (paystackValidation.status === "success" && paystackValidation.verifiedAt) {
      try {
        window.localStorage.setItem(
          paystackValidationStorageKey,
          JSON.stringify({ verifiedAt: paystackValidation.verifiedAt })
        );
      } catch {
        // ignore localStorage failures
      }
    }
  }, [
    paystackValidation.status,
    paystackValidation.verifiedAt,
    paystackValidationStorageKey,
  ]);

  useEffect(() => {
    if (!paystackSuccess) return;

    setPaystackSuccessVisible(true);
    const fadeTimer = window.setTimeout(() => {
      setPaystackSuccessVisible(false);
    }, 2000);
    const clearTimer = window.setTimeout(() => {
      setPaystackSuccess(null);
    }, 2250);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(clearTimer);
    };
  }, [paystackSuccess]);
  const [activeGateway, setActiveGateway] = useState<"Ozow" | "Yoco" | "Paystack" | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (activeGateway) dialog?.showModal();
    else dialog?.close();
  }, [activeGateway]);
  function dismissGateway() {
    if (saving || yocoSaving || paystackSaving) return;
    setActiveGateway(null);
    setForm((current) => ({ ...current, apiKey: "", privateKey: "" }));
    setYocoForm((current) => ({ ...current, publicKey: "", secretKey: "" }));
    setPaystackForm((current) => ({ ...current, secretKey: "" }));
  }
  const gateways = [
    { name: "Ozow" as const, description: "Instant bank payments", state: connection, status: readbackStatus, error },
    { name: "Yoco" as const, description: "Online card payments", state: yocoConnection, status: yocoReadbackStatus, error: yocoError },
    { name: "Paystack" as const, description: "Cards and local payment methods", state: paystackConnection, status: paystackReadbackStatus, error: paystackError },
  ];
  const selected = gateways.find((gateway) => gateway.name === activeGateway);
  const busy = saving || yocoSaving || paystackSaving;
  const selectedForm = activeGateway === "Ozow" ? form : activeGateway === "Yoco" ? yocoForm : paystackForm;
  function setMode(testMode: boolean) {
    if (activeGateway === "Ozow") setForm((current) => ({ ...current, testMode }));
    else if (activeGateway === "Yoco") setYocoForm((current) => ({ ...current, testMode }));
    else setPaystackForm((current) => ({ ...current, testMode }));
  }
  const fields = activeGateway === "Ozow" ? [
    { label: "Site code", value: form.siteCode, secret: false, change: (value: string) => setForm((current) => ({ ...current, siteCode: value })) },
    { label: "API key", value: form.apiKey, secret: true, change: (value: string) => setForm((current) => ({ ...current, apiKey: value })) },
    { label: "Private key", value: form.privateKey, secret: true, change: (value: string) => setForm((current) => ({ ...current, privateKey: value })) },
  ] : activeGateway === "Yoco" ? [
    { label: "Public key", value: yocoForm.publicKey, secret: true, change: (value: string) => setYocoForm((current) => ({ ...current, publicKey: value })) },
    { label: "Secret key", value: yocoForm.secretKey, secret: true, change: (value: string) => setYocoForm((current) => ({ ...current, secretKey: value })) },
  ] : [{ label: "Secret key", value: paystackForm.secretKey, secret: true, change: (value: string) => setPaystackForm((current) => ({ ...current, secretKey: value })) }];
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="text-3xl font-semibold tracking-tight">Payment gateways</h1><p className={cn(lightProductMutedTextClass, "mt-2")}>Connect and manage your payment providers.</p></div>
        <button type="button" className={lightProductCompactGhostButtonClass} onClick={() => void refreshAllConnections()} disabled={loadingMerchant || !merchantId}>Refresh status</button>
      </div>
      {!loadingMerchant && !merchantId ? <p role="alert" className="mb-6">Select a workspace to manage its gateways.</p> : null}
      <div className="grid gap-5 md:grid-cols-3">
        {gateways.map((gateway) => <section key={gateway.name} className={cn(lightProductPanelClass, "flex flex-col p-6")}>
          <div className="flex items-center justify-between gap-3"><h2 className="text-2xl font-semibold">{gateway.name}</h2>{gateway.status === "available" ? <span className={lightProductStatusPillClass(gateway.state.testMode ? "muted" : "success")}>{gateway.state.testMode ? "Test" : "Live"}</span> : null}</div>
          <p className={cn(lightProductMutedTextClass, "mt-2 text-sm")}>{gateway.description}</p>
          <div className="my-7" aria-live="polite"><span className={lightProductStatusPillClass(gateway.status === "error" ? "warning" : gateway.state.connected ? "success" : "muted")}>{gateway.status === "loading" ? "Checking…" : gateway.status === "error" ? "Status unavailable" : gateway.state.connected ? "✓ Credentials saved" : "Not connected"}</span></div>
          {gateway.error ? <p role="alert" className="mb-4 text-sm">{gateway.error}</p> : null}
          <button type="button" className={cn(lightProductCompactGhostButtonClass, "mt-auto self-start")} disabled={!merchantId || gateway.status === "loading"} onClick={() => { if (gateway.name === "Paystack") openPaystackPanel(gateway.state.connected ? "manage" : "connect"); setActiveGateway(gateway.name); }}>{gateway.state.connected ? "Manage" : "Connect"}<span className="sr-only"> {gateway.name}</span></button>
        </section>)}
      </div>
      <p className={cn(lightProductMutedTextClass, "mt-6 text-sm")}>Credentials stay hidden after saving. Manage a gateway to update its keys or mode.</p>
      <dialog ref={dialogRef} aria-labelledby="gateway-title" onCancel={(event) => { event.preventDefault(); dismissGateway(); }} onClose={() => setActiveGateway(null)} className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-lg border-l border-[#34564c] bg-[#142d2d] p-0 text-[#edf5ef] shadow-2xl backdrop:bg-black/50">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-[#34564c] p-6"><h2 id="gateway-title" className="text-2xl font-semibold">{activeGateway}</h2><button type="button" onClick={dismissGateway} disabled={busy} className="min-h-11 rounded-lg border border-[#34564c] px-4">Close</button></div>
          <form className="flex min-h-0 flex-1 flex-col" onSubmit={(event) => { event.preventDefault(); if (activeGateway === "Ozow") void saveConnection(); else if (activeGateway === "Yoco") void saveYocoConnection(); else void savePaystackConnection(); }}>
            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              <p className="text-sm text-[#b5c9bf]">{selected?.state.connected ? "Enter replacement credentials to update this connection." : "Enter the credentials from your provider dashboard."}</p>
              {fields.map((field) => <label key={`${activeGateway}-${field.label}`} className="block"><span className="mb-2 block text-sm">{field.label}</span><input autoFocus={field === fields[0]} required type={field.secret ? "password" : "text"} autoComplete="new-password" value={field.value} disabled={busy} onChange={(event) => field.change(event.target.value)} className="min-h-12 w-full rounded-lg border border-[#44685c] bg-[#0b1c20] px-3 text-[#edf5ef] outline-none focus:border-[#c3f66a]" /></label>)}
              <fieldset disabled={busy}><legend className="mb-2 text-sm">Environment</legend><div className="grid grid-cols-2 gap-2">{[true, false].map((test) => <label key={String(test)} className={cn("cursor-pointer rounded-lg border px-4 py-3 text-center", selectedForm.testMode === test ? "border-[#c3f66a] bg-[#c3f66a] text-[#0b1c20]" : "border-[#44685c]")}><input className="sr-only" type="radio" name="environment" checked={selectedForm.testMode === test} onChange={() => setMode(test)} />{test ? "Test" : "Live"}</label>)}</div></fieldset>
              {activeGateway === "Paystack" && paystackModeMismatch ? <p role="alert">The key prefix must match the selected environment.</p> : null}
              {selected?.error ? <p role="alert" className="rounded-lg border border-rose-400 p-3 text-sm">{selected.error}</p> : null}
              {(activeGateway === "Ozow" ? success : activeGateway === "Yoco" ? yocoSuccess : paystackSuccess) ? <p role="status" className="text-sm text-[#c3f66a]">{activeGateway === "Ozow" ? success : activeGateway === "Yoco" ? yocoSuccess : paystackSuccess}</p> : null}
              {activeGateway === "Paystack" && paystackConnection.connected ? <button type="button" disabled={paystackTesting || busy} onClick={() => void testPaystackConnection()} className="min-h-11 rounded-lg border border-[#44685c] px-4">{paystackTesting ? "Testing…" : "Test saved connection"}</button> : null}
              {activeGateway === "Paystack" && paystackValidation.message ? <p role="status" className="text-sm">{paystackValidation.message}</p> : null}
              {selected?.state.updatedAt ? <p className="text-xs text-[#b5c9bf]">Updated {formatTimestamp(selected.state.updatedAt)}</p> : null}
            </div>
            <div className="border-t border-[#34564c] p-6"><button type="submit" disabled={busy || (activeGateway === "Ozow" ? !canSave : activeGateway === "Yoco" ? !yocoCanSave : !paystackCanSave)} className="min-h-12 w-full rounded-lg bg-[#c3f66a] px-4 font-semibold text-[#0b1c20] disabled:opacity-40">{busy ? "Saving…" : "Save connection"}</button><p className="mt-3 text-center text-xs text-[#b5c9bf]">Keys stay hidden after saving.</p></div>
          </form>
        </div>
      </dialog>
    </div>
  );
}
