export type SetupEvidence = "confirmed" | "not-started" | "unknown";

type GatewayEvidence = {
  connected: boolean;
  connectionKnown: boolean;
};

type FirstPaymentEvidence = {
  provider: SetupEvidence;
  testKey: SetupEvidence;
  workspaceActive: boolean;
};

type ChecklistStep = {
  id: "provider" | "key" | "test" | "live";
  title: string;
  status: string;
  tone: "success" | "warning" | "muted";
  detail: string;
  href: string;
  action: string;
};

export function providerSetupEvidence(
  gateways: readonly GatewayEvidence[] | null,
): SetupEvidence {
  if (gateways?.some((gateway) => gateway.connectionKnown && gateway.connected)) return "confirmed";
  if (gateways?.length && gateways.every((gateway) => gateway.connectionKnown)) return "not-started";
  return "unknown";
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function testKeySetupEvidence(payload: unknown): SetupEvidence {
  const rawRows = Array.isArray(payload) ? payload : asRecord(payload)?.items;
  if (!Array.isArray(rawRows)) return "unknown";

  let incomplete = false;
  for (const raw of rawRows) {
    const row = asRecord(raw);
    if (!row || typeof row.id !== "string") {
      incomplete = true;
      continue;
    }
    if (typeof row.revokedAt === "string" && row.revokedAt.trim()) continue;
    const prefix = typeof row.prefix === "string" ? row.prefix.toLowerCase() : "";
    const test = row.environment === "test" || (row.environment !== "live" && prefix.startsWith("ck_test"));
    const live = row.environment === "live" || prefix.startsWith("ck_live");
    // An untyped legacy key is not proof that a test key exists.
    if (test && !live && row.revokedAt === null) return "confirmed";
    if (!live) incomplete = true;
  }
  return incomplete ? "unknown" : "not-started";
}

export function getFirstPaymentChecklist(evidence: FirstPaymentEvidence): ChecklistStep[] {
  const providerDetail = {
    confirmed: "At least one provider is configured. Check it is in test mode before testing.",
    "not-started": "No Ozow, Yoco or Paystack setup was found. Configure a provider in test mode before going live.",
    unknown: "We couldn't verify your provider setup. Check the payment providers page.",
  };
  const keyDetail = {
    confirmed: "This workspace has an active test key. Keep your secret on your server.",
    "not-started": "Create a Stackaura key in the Test environment, not Live.",
    unknown: "We couldn't verify your test keys. Open API keys to check.",
  };

  return [
    {
      id: "provider",
      title: "Connect a payment provider",
      status: evidence.provider === "confirmed" ? "Configured" : evidence.provider === "not-started" ? "No console provider configured" : "Not verified",
      tone: evidence.provider === "confirmed" ? "success" : "muted",
      detail: providerDetail[evidence.provider],
      href: "/dashboard/gateways",
      action: "Manage providers",
    },
    {
      id: "key",
      title: "Create a test API key",
      status: evidence.testKey === "confirmed" ? "Test key exists" : evidence.testKey === "not-started" ? "No active test key" : "Not verified",
      tone: evidence.testKey === "confirmed" ? "success" : "muted",
      detail: keyDetail[evidence.testKey],
      href: "/dashboard/api-keys",
      action: "Manage API keys",
    },
    {
      id: "test",
      title: "Run a safe test",
      status: "Not verified here",
      tone: "muted",
      detail: "Use your test key and approved test API URL for a read-only request. It checks access without creating or charging a payment.",
      href: "/docs#test-api-key",
      action: "Open test instructions",
    },
    {
      id: "live",
      title: "Get ready to go live",
      status: evidence.workspaceActive ? "Review before going live" : "Workspace inactive",
      tone: evidence.workspaceActive ? "muted" : "warning",
      detail: "Confirm verification, your live provider setup, and approved pricing before taking real payments.",
      href: "/dashboard/verification/individual",
      action: "Review verification",
    },
  ];
}
