import type { ReactNode } from "react";
import { unstable_rethrow } from "next/navigation";
import { cn } from "../../components/stackaura-ui";
import {
  AdminOverviewFetchError,
  getAdminOverview,
  type AdminOverviewResponse,
} from "../../lib/admin";

function formatCurrencyFromCents(amountCents: number) {
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    maximumFractionDigits: 2,
  }).format(amountCents / 100);
}

function formatShortCurrencyFromCents(amountCents: number) {
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(amountCents / 100);
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-ZA").format(value);
}

function formatPercent(value: number) {
  return `${value.toFixed(1)}%`;
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-ZA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Johannesburg",
  }).format(new Date(value));
}

function metricTone(value: "success" | "violet" | "warning" | "muted") {
  return cn("console-status", value !== "muted" && `console-status-${value}`);
}

function renderStatusPill(status: string) {
  const normalized = status.toUpperCase();
  if (normalized === "PAID" || normalized === "SUCCESS" || normalized === "SENT") {
    return <span className={metricTone("success")}>{status}</span>;
  }

  if (normalized === "FAILED" || normalized === "CANCELLED") {
    return <span className={metricTone("warning")}>{status}</span>;
  }

  if (normalized === "PENDING" || normalized === "ESCALATED") {
    return <span className={metricTone("violet")}>{status}</span>;
  }

  return <span className={metricTone("muted")}>{status}</span>;
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="console-inset min-w-0 p-5 text-sm leading-7 console-muted">
      {message}
    </div>
  );
}

function MetricCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="console-panel min-w-0 p-4">
      <div className="console-muted text-sm font-medium">{label}</div>
      <div className="mt-2 break-words text-2xl font-semibold tabular-nums">{value}</div>
      <p className="console-muted mt-1 text-sm leading-5">{detail}</p>
    </div>
  );
}

function ReportSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="console-panel group">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded px-4 py-3 font-semibold focus-visible:outline-2 focus-visible:outline-[var(--console-accent)] [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden="true" className="console-muted group-open:rotate-180">⌄</span>
      </summary>
      <div className="space-y-4 border-t border-[var(--console-border)] p-3 sm:p-4">
        {children}
      </div>
    </details>
  );
}

function MiniTrendChart({
  title,
  description,
  data,
  valueKey,
  valueFormatter = formatNumber,
}: {
  title: string;
  description: string;
  data: Array<Record<string, number | string | null>>;
  valueKey: string;
  valueFormatter?: (value: number) => string;
}) {
  const points = data.slice(-14);
  const max = Math.max(
    1,
    ...points.map((point) =>
      typeof point[valueKey] === "number" ? (point[valueKey] as number) : 0
    )
  );

  return (
    <div className="console-panel min-w-0 p-6">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="console-muted mt-3 max-w-2xl text-sm">{description}</p>

      {points.length === 0 ? (
        <div className="mt-6">
          <EmptyState message="No data yet." />
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <div className="flex h-48 min-w-[24rem] items-end gap-1">
            {points.map((point) => {
              const value = typeof point[valueKey] === "number" ? (point[valueKey] as number) : 0;
              const height = `${(value / max) * 100}%`;

              return (
                <div key={String(point.date)} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                  <div className="text-[11px] font-medium console-muted">
                    {valueFormatter(value)}
                  </div>
                  <div className="flex h-40 w-full items-end rounded-[18px] bg-[var(--console-inset)] px-1.5 pb-1.5">
                    <div
                      className="w-full rounded-sm bg-[var(--console-accent)]"
                      style={{ height }}
                    />
                  </div>
                  <div className="text-[10px] uppercase console-muted">
                    {String(point.date).slice(5)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function GatewayUsagePanel({
  data,
}: {
  data: AdminOverviewResponse["payments"]["gatewayUsage"];
}) {
  const max = Math.max(1, ...data.map((item) => item.count));

  return (
    <div className="console-panel min-w-0 p-6">
      <h2 className="text-base font-semibold">Gateway usage breakdown</h2>
      <p className="console-muted mt-3 text-sm">
        Real gateway mix resolved from the latest attempt on each payment.
      </p>

      <div className="mt-6 space-y-4">
        {data.length === 0 ? (
          <EmptyState message="No payment gateway usage yet." />
        ) : (
          data.map((item) => (
            <div key={item.gateway} className="console-inset min-w-0 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-base font-semibold text-[var(--console-text)]">{item.label}</div>
                  <div className="text-sm console-muted">{formatCurrencyFromCents(item.volumeCents)}</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-semibold text-[var(--console-text)]">{formatNumber(item.count)}</div>
                  <div className="text-xs uppercase console-muted">payments</div>
                </div>
              </div>
              <div className="mt-4 h-2 rounded-full bg-[var(--console-inset)]">
                <div
                  className="h-2 rounded-full bg-[var(--console-accent)]"
                  style={{ width: `${Math.max(10, (item.count / max) * 100)}%` }}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function RevenueByMerchantPanel({
  title,
  description,
  items,
  metricKey,
}: {
  title: string;
  description: string;
  items: AdminOverviewResponse["revenue"]["revenueByMerchant"];
  metricKey: "grossVolumeCents" | "stackauraFeeCents";
}) {
  const rows = items.slice(0, 6);
  const max = Math.max(1, ...rows.map((item) => item[metricKey]));

  return (
    <div className="console-panel min-w-0 p-6">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="console-muted mt-3 text-sm">{description}</p>

      {rows.length === 0 ? (
        <div className="mt-6">
          <EmptyState message="No successful merchant payments yet." />
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {rows.map((item) => (
            <div key={`${item.merchantId}-${metricKey}`} className="console-inset min-w-0 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-base font-semibold text-[var(--console-text)]">{item.merchantName}</div>
                  <div className="text-sm console-muted">
                    {formatNumber(item.paymentCount)} payments
                  </div>
                </div>
                <div className="text-right text-base font-semibold text-[var(--console-text)]">
                  {formatCurrencyFromCents(item[metricKey])}
                </div>
              </div>
              <div className="mt-4 h-2 rounded-full bg-[var(--console-inset)]">
                <div
                  className="h-2 rounded-full bg-[var(--console-accent)]"
                  style={{ width: `${Math.max(10, (item[metricKey] / max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function FunnelPanel({ funnel }: { funnel: AdminOverviewResponse["funnel"] }) {
  const orderedStages: Array<{
    key: keyof AdminOverviewResponse["funnel"]["counts"];
    label: string;
    tone: "success" | "violet" | "warning" | "muted";
  }> = [
    { key: "created", label: "Created", tone: "muted" },
    { key: "pending", label: "Pending", tone: "violet" },
    { key: "paid", label: "Paid", tone: "success" },
    { key: "failed", label: "Failed", tone: "warning" },
    { key: "cancelled", label: "Cancelled", tone: "warning" },
    { key: "expired", label: "Expired", tone: "muted" },
  ];
  const max = Math.max(1, ...orderedStages.map((stage) => funnel.counts[stage.key]));
  const trendPoints = funnel.overTime.slice(-14);

  return (
    <div className="console-panel min-w-0 p-6">
      <h2 className="text-base font-semibold">Payment funnel</h2>
      <p className="console-muted mt-3 text-sm">
        Current payment-state mix plus conversion from created to pending and paid.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {orderedStages.map((stage) => (
          <div key={stage.key} className="console-inset min-w-0 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-medium uppercase console-muted">
                {stage.label}
              </div>
              <span className={metricTone(stage.tone)}>{stage.label}</span>
            </div>
            <div className="mt-3 text-3xl font-semibold tracking-tight text-[var(--console-text)]">
              {formatNumber(funnel.counts[stage.key])}
            </div>
            <div className="mt-4 h-2 rounded-full bg-[var(--console-inset)]">
              <div
                className="h-2 rounded-full bg-[var(--console-accent)]"
                style={{ width: `${Math.max(8, (funnel.counts[stage.key] / max) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="console-inset min-w-0 p-4">
          <div className="text-xs uppercase console-muted">Created → pending</div>
          <div className="mt-2 text-2xl font-semibold text-[var(--console-text)]">
            {formatPercent(funnel.conversion.createdToPendingPct)}
          </div>
        </div>
        <div className="console-inset min-w-0 p-4">
          <div className="text-xs uppercase console-muted">Pending → paid</div>
          <div className="mt-2 text-2xl font-semibold text-[var(--console-text)]">
            {formatPercent(funnel.conversion.pendingToPaidPct)}
          </div>
        </div>
        <div className="console-inset min-w-0 p-4">
          <div className="text-xs uppercase console-muted">Created → paid</div>
          <div className="mt-2 text-2xl font-semibold text-[var(--console-text)]">
            {formatPercent(funnel.conversion.createdToPaidPct)}
          </div>
        </div>
        <div className="console-inset min-w-0 p-4">
          <div className="text-xs uppercase console-muted">Pending → terminal</div>
          <div className="mt-2 text-2xl font-semibold text-[var(--console-text)]">
            {formatPercent(funnel.conversion.pendingToTerminalPct)}
          </div>
        </div>
      </div>

      <div className="mt-6">
        <div className="text-xs font-medium uppercase console-muted">
          Stage trends (14 days)
        </div>
        {trendPoints.length === 0 ? (
          <div className="mt-4">
            <EmptyState message="No funnel trend data yet." />
          </div>
        ) : (
          <div className="mt-4 grid gap-3">
            {orderedStages.map((stage) => {
              const stageMax = Math.max(1, ...trendPoints.map((point) => point[stage.key]));

              return (
                <div key={`trend-${stage.key}`} className="console-inset min-w-0 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-medium text-[var(--console-text)]">{stage.label}</div>
                    <span className={metricTone(stage.tone)}>
                      {formatNumber(funnel.counts[stage.key])}
                    </span>
                  </div>
                  <div className="mt-4 flex h-12 items-end gap-1.5">
                    {trendPoints.map((point) => (
                      <div key={`${stage.key}-${point.date}`} className="flex flex-1 items-end">
                        <div
                          className="w-full rounded-[999px] bg-[var(--console-accent)]"
                          style={{
                            height: `${Math.max(8, (point[stage.key] / stageMax) * 100)}%`,
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function GatewayHealthPanel({
  data,
}: {
  data: AdminOverviewResponse["gatewayHealth"]["byGateway"];
}) {
  return (
    <div className="console-panel min-w-0 p-6">
      <h2 className="text-base font-semibold">Gateway health</h2>
      <p className="console-muted mt-3 text-sm">
        Terminal outcome rates, failover volume, and resolution time by final gateway.
      </p>

      {data.length === 0 ? (
        <div className="mt-6">
          <EmptyState message="No gateway health data yet." />
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {data.map((gateway) => (
            <div key={gateway.gateway} className="console-inset min-w-0 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-base font-semibold text-[var(--console-text)]">{gateway.label}</div>
                  <div className="mt-1 text-sm console-muted">
                    {formatNumber(gateway.totalPayments)} payments · {formatPercent(gateway.successRate)} success
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className={metricTone("success")}>{formatPercent(gateway.successRate)} success</span>
                  <span className={metricTone("warning")}>{formatPercent(gateway.failureRate)} failed</span>
                  <span className={metricTone("muted")}>{formatPercent(gateway.cancelRate)} cancelled</span>
                </div>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <div>
                  <div className="text-xs uppercase console-muted">Failovers landing here</div>
                  <div className="mt-1 text-lg font-semibold text-[var(--console-text)]">
                    {formatNumber(gateway.failoverCount)}
                  </div>
                </div>
                <div>
                  <div className="text-xs uppercase console-muted">Avg resolution</div>
                  <div className="mt-1 text-lg font-semibold text-[var(--console-text)]">
                    {gateway.avgResolutionMinutes === null
                      ? "Unavailable"
                      : `${gateway.avgResolutionMinutes.toFixed(1)} min`}
                  </div>
                </div>
                <div>
                  <div className="text-xs uppercase console-muted">Webhook issues</div>
                  <div className="mt-1 text-lg font-semibold text-[var(--console-text)]">
                    {gateway.webhookIssueCount === null ? "Unavailable" : formatNumber(gateway.webhookIssueCount)}
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <div className="text-xs uppercase console-muted">Latest failing references</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {gateway.latestFailingReferences.length === 0 ? (
                    <span className="text-sm console-muted">No recent failing references.</span>
                  ) : (
                    gateway.latestFailingReferences.map((item) => (
                      <span
                        key={`${gateway.gateway}-${item.reference}-${item.createdAt}`}
                        className="rounded-full border border-[var(--console-border)] bg-[var(--console-inset)] px-3 py-1 text-xs font-medium uppercase console-muted"
                      >
                        {item.reference}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function FeeBearingPaymentTable({
  payments,
}: {
  payments: AdminOverviewResponse["revenue"]["recentFeeBearingPayments"];
}) {
  return (
    <div className="console-panel min-w-0 p-6">
      <h2 className="text-base font-semibold">Recent fee-bearing payments</h2>
      <p className="console-muted mt-3 text-sm">
        Successful payments already carrying real stored Stackaura fee values.
      </p>

      {payments.length === 0 ? (
        <div className="mt-6">
          <EmptyState message="No successful fee-bearing payments yet." />
        </div>
      ) : (
        <div className="console-inset mt-4 overflow-x-auto">
          <div className="grid min-w-[32rem] grid-cols-[1.1fr_1fr_0.8fr_0.8fr] gap-3 border-b border-[var(--console-border)] px-4 py-3 text-xs font-medium uppercase console-muted">
            <div>Reference</div>
            <div>Merchant</div>
            <div>Base</div>
            <div>Stackaura fee</div>
          </div>
          <div className="min-w-[32rem] divide-y divide-[var(--console-border)]">
            {payments.map((payment) => (
              <div
                key={`${payment.reference}-${payment.createdAt}`}
                className="grid min-w-[32rem] grid-cols-[1.1fr_1fr_0.8fr_0.8fr] gap-3 px-4 py-4 text-sm console-muted"
              >
                <div>
                  <div className="font-semibold text-[var(--console-text)]">{payment.reference}</div>
                  <div className="mt-1 text-xs console-muted">
                    {payment.gatewayLabel} · {formatDateTime(payment.createdAt)}
                  </div>
                </div>
                <div className="font-medium text-[var(--console-text)]">{payment.merchantName}</div>
                <div>{formatCurrencyFromCents(payment.baseAmountCents)}</div>
                <div className="font-semibold text-[var(--console-text)]">
                  {formatCurrencyFromCents(payment.platformFeeCents)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function RecentOutcomeTable({
  outcomes,
}: {
  outcomes: AdminOverviewResponse["payments"]["recentOutcomes"];
}) {
  return (
    <div className="console-panel min-w-0 p-6">
      <h2 className="text-base font-semibold">Recent payment outcomes</h2>
      <p className="console-muted mt-3 text-sm">
        Latest successful and failed real merchant payments across the platform.
      </p>

      {outcomes.length === 0 ? (
        <div className="mt-6">
          <EmptyState message="No payment outcomes recorded yet." />
        </div>
      ) : (
        <div className="console-inset mt-4 overflow-x-auto">
          <div className="grid min-w-[32rem] grid-cols-[1.2fr_1fr_0.8fr_0.9fr] gap-3 border-b border-[var(--console-border)] px-4 py-3 text-xs font-medium uppercase console-muted">
            <div>Reference</div>
            <div>Merchant</div>
            <div>Gateway</div>
            <div>Outcome</div>
          </div>
          <div className="min-w-[32rem] divide-y divide-[var(--console-border)]">
            {outcomes.map((outcome) => (
              <div
                key={`${outcome.reference}-${outcome.createdAt}`}
                className="grid min-w-[32rem] grid-cols-[1.2fr_1fr_0.8fr_0.9fr] gap-3 px-4 py-4 text-sm console-muted"
              >
                <div>
                  <div className="font-semibold text-[var(--console-text)]">{outcome.reference}</div>
                  <div className="mt-1 text-xs console-muted">
                    {formatCurrencyFromCents(outcome.amountCents)} · {formatDateTime(outcome.createdAt)}
                  </div>
                </div>
                <div className="font-medium text-[var(--console-text)]">{outcome.merchantName}</div>
                <div>{outcome.gatewayLabel}</div>
                <div>{renderStatusPill(outcome.status)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function IssueList({
  title,
  description,
  issues,
}: {
  title: string;
  description: string;
  issues: Array<{
    key: string;
    title: string;
    merchantName: string;
    status: string;
    detail: string;
    createdAt: string;
  }>;
}) {
  return (
    <div className="console-panel min-w-0 p-6">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="console-muted mt-3 text-sm">{description}</p>

      <div className="mt-6 space-y-3">
        {issues.length === 0 ? (
          <EmptyState message="No issues to review right now." />
        ) : (
          issues.map((issue) => (
            <div key={issue.key} className="console-inset min-w-0 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-[var(--console-text)]">{issue.title}</div>
                  <div className="mt-1 text-sm console-muted">{issue.merchantName}</div>
                </div>
                {renderStatusPill(issue.status)}
              </div>
              <p className="mt-3 text-sm leading-6 console-muted">{issue.detail}</p>
              <div className="mt-3 text-xs uppercase console-muted">
                {formatDateTime(issue.createdAt)}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default async function AdminOverviewPage() {
  let overview: AdminOverviewResponse | null = null;
  let unavailable = false;
  let failureStatus: number | null = null;

  try {
    overview = await getAdminOverview();
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof AdminOverviewFetchError) {
      failureStatus = error.status;
    }
    unavailable = true;
  }

  if (!overview || unavailable) {
    return (
      <main className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6">
        <h1 className="text-2xl font-semibold">Admin overview</h1>
        <div className="console-panel p-5">
          <h2 className="text-base font-semibold">Analytics unavailable</h2>
          <p className="console-muted mt-1 text-sm">Refresh the page to try again.</p>
          {failureStatus !== null && <p className="console-muted mt-2 text-sm">Backend status {failureStatus}</p>}
        </div>
      </main>
    );
  }

  const topMetrics = [
    {
      label: "Gross volume",
      value: formatCurrencyFromCents(overview.revenue.grossProcessedVolumeCents),
      detail: "Successful processed volume charged through Stackaura-managed payment flows.",
    },
    {
      label: "Stackaura revenue",
      value: formatCurrencyFromCents(overview.revenue.stackauraFeeEarnedCents),
      detail: "Real stored Stackaura platform fees earned from successful payments.",
    },
    {
      label: "Provider fees",
      value:
        overview.revenue.providerFeesObservedCents === null
          ? "Unavailable"
          : formatCurrencyFromCents(overview.revenue.providerFeesObservedCents),
      detail: overview.revenue.providerFeesAvailable
        ? "Observed provider fee amounts captured from stored payment data."
        : "Provider fees are unavailable from connected gateways.",
    },
    {
      label: "Net volume",
      value:
        overview.revenue.netVolumeAfterProviderFeesCents === null
          ? formatCurrencyFromCents(
              overview.revenue.grossProcessedVolumeCents -
                overview.revenue.stackauraFeeEarnedCents
            )
          : formatCurrencyFromCents(overview.revenue.netVolumeAfterProviderFeesCents),
      detail: overview.revenue.providerFeesAvailable
        ? "Merchant receivable after provider fees where provider costs are known."
        : "Merchant receivable before provider fees.",
    },
  ];

  const secondaryMetrics = [
    {
      label: "Created",
      value: formatNumber(overview.funnel.counts.created),
      detail: "Payments currently still in CREATED status.",
    },
    {
      label: "Pending",
      value: formatNumber(overview.funnel.counts.pending),
      detail: "Payments waiting on provider completion or user action.",
    },
    {
      label: "Paid",
      value: formatNumber(overview.funnel.counts.paid),
      detail: `Success rate ${formatPercent(overview.payments.successRate)} across terminal payments.`,
    },
    {
      label: "Failed / cancelled",
      value: formatNumber(
        overview.funnel.counts.failed + overview.funnel.counts.cancelled
      ),
      detail: `${formatNumber(overview.funnel.counts.failed)} failed · ${formatNumber(
        overview.funnel.counts.cancelled
      )} cancelled`,
    },
  ];

  const businessMetrics = [
    {
      label: "Total merchants",
      value: formatNumber(overview.business.totalMerchants),
      detail: "All merchant workspaces currently recorded in the platform database.",
    },
    {
      label: "New signups",
      value: formatNumber(overview.business.newSignups.last7Days),
      detail: `${formatNumber(overview.business.newSignups.today)} today · ${formatNumber(
        overview.business.newSignups.last30Days
      )} in 30 days`,
    },
    {
      label: "Active merchants",
      value: formatNumber(overview.business.activeMerchants),
      detail: "Merchant workspaces currently marked active in the backend.",
    },
    {
      label: "Avg fee / payment",
      value: formatCurrencyFromCents(overview.revenue.averageFeePerPaymentCents),
      detail: "Average Stackaura fee on successful fee-bearing payments.",
    },
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="text-2xl font-semibold">Admin overview</h1>
        <p className="console-muted text-sm">
          Updated <time dateTime={overview.generatedAt}>{formatDateTime(overview.generatedAt)}</time>
        </p>
      </header>

      <section aria-label="Key metrics" className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[topMetrics[0], topMetrics[1], secondaryMetrics[2], businessMetrics[0]].map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </section>

      <section aria-labelledby="reports-heading" className="mt-6 space-y-3">
        <h2 id="reports-heading" className="text-base font-semibold">Reports</h2>
        <ReportSection title="Revenue and fees">
          <div className="grid gap-3 sm:grid-cols-3">
            {[...topMetrics.slice(2), businessMetrics[3]].map((metric) => (
              <MetricCard key={metric.label} {...metric} />
            ))}
          </div>
          <section className="grid gap-4">
            <MiniTrendChart
              title="Revenue over time"
              description="Daily Stackaura fee earned from successful payments over the last 14 days."
              data={overview.revenue.revenueOverTime}
              valueKey="stackauraFeeCents"
              valueFormatter={formatShortCurrencyFromCents}

            />
          </section>
          <section className="grid gap-4 xl:grid-cols-2">
            <RevenueByMerchantPanel
              title="Top merchants by volume"
              description="Successful processed volume ranked across merchants."
              items={overview.revenue.revenueByMerchant}
              metricKey="grossVolumeCents"
            />
            <RevenueByMerchantPanel
              title="Top merchants by Stackaura fee"
              description="Merchants currently generating the most stored Stackaura fee revenue."
              items={overview.revenue.revenueByMerchant.slice().sort((a, b) => b.stackauraFeeCents - a.stackauraFeeCents)}
              metricKey="stackauraFeeCents"
            />
          </section>
          <section className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
            <FeeBearingPaymentTable payments={overview.revenue.recentFeeBearingPayments} />
            <div className="console-panel min-w-0 p-6">
              <h2 className="text-base font-semibold">Revenue by gateway</h2>
              <p className="console-muted mt-3 text-sm">
                Fee-earned and processed volume by final successful gateway.
              </p>

              <div className="mt-6 space-y-4">
                {overview.revenue.revenueByGateway.length === 0 ? (
                  <EmptyState message="No successful gateway revenue data yet." />
                ) : (
                  overview.revenue.revenueByGateway.map((gateway) => (
                    <div key={gateway.gateway} className="console-inset min-w-0 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="text-base font-semibold text-[var(--console-text)]">{gateway.label}</div>
                          <div className="text-sm console-muted">
                            {formatNumber(gateway.paymentCount)} payments
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-semibold text-[var(--console-text)]">
                            {formatCurrencyFromCents(gateway.grossVolumeCents)}
                          </div>
                          <div className="text-xs uppercase console-muted">
                            Gross volume
                          </div>
                        </div>
                      </div>
                      <div className="mt-4 grid gap-3 md:grid-cols-2">
                        <div>
                          <div className="text-xs uppercase console-muted">Stackaura fee</div>
                          <div className="mt-1 text-lg font-semibold text-[var(--console-text)]">
                            {formatCurrencyFromCents(gateway.stackauraFeeCents)}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs uppercase console-muted">Provider fees</div>
                          <div className="mt-1 text-lg font-semibold text-[var(--console-text)]">
                            {gateway.providerFeeObservedCents === null
                              ? "Unavailable"
                              : formatCurrencyFromCents(gateway.providerFeeObservedCents)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </ReportSection>
        <ReportSection title="Payments and routing">
          <div className="grid gap-3 sm:grid-cols-3">
            {[...secondaryMetrics.slice(0, 2), secondaryMetrics[3]].map((metric) => (
              <MetricCard key={metric.label} {...metric} />
            ))}
          </div>
          <section className="grid gap-4 xl:grid-cols-[1.55fr_0.95fr]">
            <MiniTrendChart
              title="Payments over time"
              description="Daily payment outcomes over the last 14 days."
              data={overview.payments.paymentsOverTime}
              valueKey="total"

            />
            <FunnelPanel funnel={overview.funnel} />
          </section>
          <section className="grid gap-4 xl:grid-cols-[0.95fr_1.55fr]">
            <GatewayUsagePanel data={overview.payments.gatewayUsage} />
            <RecentOutcomeTable outcomes={overview.payments.recentOutcomes} />
          </section>
        </ReportSection>
        <ReportSection title="Merchant growth">
          <div className="grid gap-3 sm:grid-cols-2">
            {businessMetrics.slice(1, 3).map((metric) => (
              <MetricCard key={metric.label} {...metric} />
            ))}
          </div>
          <MiniTrendChart
            title="Merchant growth"
            description="Daily merchant signups over the last 14 days."
            data={overview.business.signupTrend}
            valueKey="count"

          />
        </ReportSection>
        <ReportSection title="Gateway health and operational issues">
          <section className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
            <GatewayHealthPanel data={overview.gatewayHealth.byGateway} />
            <IssueList
              title="Recent gateway incidents"
              description="Latest failed and cancelled outcomes grouped from real payment records."
              issues={overview.gatewayHealth.recentIncidents.map((issue) => ({
                key: `${issue.reference}-${issue.createdAt}`,
                title: issue.reference,
                merchantName: issue.merchantName,
                status: issue.status,
                detail: `${issue.gatewayLabel} · ${issue.routeSummary}`,
                createdAt: issue.createdAt,
              }))}
            />
          </section>
          <section className="grid gap-4 xl:grid-cols-3">
            <IssueList
              title="Recent operational issues"
              description="Latest cross-platform problems spanning payments, webhooks, and support."
              issues={overview.operations.recentIssues.map((issue) => ({
                key: `${issue.kind}-${issue.title}-${issue.createdAt}`,
                title: issue.title,
                merchantName: issue.merchantName,
                status: issue.status,
                detail: issue.detail,
                createdAt: issue.createdAt,
              }))}
            />

            <IssueList
              title="Recent payment errors"
              description="Latest failed payment outcomes and their routing summaries."
              issues={overview.payments.recentErrors.map((issue) => ({
                key: `${issue.reference}-${issue.createdAt}`,
                title: issue.reference,
                merchantName: issue.merchantName,
                status: issue.status,
                detail: issue.routeSummary,
                createdAt: issue.createdAt,
              }))}
            />

            <div className="console-panel min-w-0 p-6">
              <h2 className="text-base font-semibold">Support and webhook health</h2>
              <p className="console-muted mt-3 text-sm">
                Operational queues and recent human handoff activity.
              </p>

              <div className="mt-6 grid gap-3">
                <div className="console-inset min-w-0 p-4">
                  <div className="text-sm font-medium uppercase console-muted">
                    Support conversations
                  </div>
                  <div className="mt-2 text-3xl font-semibold tracking-tight text-[var(--console-text)]">
                    {formatNumber(overview.operations.support.conversationCount)}
                  </div>
                </div>

                <div className="console-inset min-w-0 p-4">
                  <div className="text-sm font-medium uppercase console-muted">
                    Support escalations
                  </div>
                  <div className="mt-2 text-3xl font-semibold tracking-tight text-[var(--console-text)]">
                    {formatNumber(overview.operations.support.escalationCount)}
                  </div>
                </div>

                <div className="console-inset min-w-0 p-4">
                  <div className="text-sm font-medium uppercase console-muted">
                    Latest escalations
                  </div>
                  <div className="mt-4 space-y-3">
                    {overview.operations.support.recentEscalations.length === 0 ? (
                      <div className="text-sm console-muted">No support escalations yet.</div>
                    ) : (
                      overview.operations.support.recentEscalations.map((escalation) => (
                        <div key={escalation.id} className="rounded-[20px] border border-white/44 bg-[var(--console-inset)] px-4 py-3">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="font-semibold text-[var(--console-text)]">{escalation.merchantName}</div>
                              <div className="mt-1 text-sm console-muted">{escalation.conversationTitle}</div>
                            </div>
                            {renderStatusPill(escalation.status)}
                          </div>
                          <div className="mt-3 text-sm leading-6 console-muted">{escalation.reason}</div>
                          <div className="mt-3 text-xs uppercase console-muted">
                            {formatDateTime(escalation.createdAt)}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="console-inset min-w-0 p-4">
                  <div className="text-sm font-medium uppercase console-muted">
                    Recent webhook issues
                  </div>
                  <div className="mt-4 space-y-3">
                    {overview.operations.webhookIssues.recent.length === 0 ? (
                      <div className="text-sm console-muted">No webhook delivery issues yet.</div>
                    ) : (
                      overview.operations.webhookIssues.recent.map((issue) => (
                        <div key={issue.id} className="rounded-[20px] border border-white/44 bg-[var(--console-inset)] px-4 py-3">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="font-semibold text-[var(--console-text)]">{issue.merchantName}</div>
                              <div className="mt-1 text-sm console-muted">{issue.event}</div>
                            </div>
                            {renderStatusPill(issue.status)}
                          </div>
                          <div className="mt-3 text-sm leading-6 console-muted">
                            {issue.lastError ?? "Delivery issue recorded without an error message."}
                          </div>
                          <div className="mt-3 text-xs uppercase console-muted">
                            {formatDateTime(issue.updatedAt)} · {formatNumber(issue.attempts)} attempts
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="console-inset min-w-0 p-4">
                  <div className="text-sm font-medium uppercase console-muted">
                    Data notes
                  </div>
                  <ul className="mt-4 space-y-3 text-sm leading-6 console-muted">
                    <li>{overview.dataNotes.successRate}</li>
                    <li>{overview.dataNotes.failoverCount}</li>
                    <li>{overview.dataNotes.gatewayUsage}</li>
                    <li>{overview.gatewayHealth.dataNotes.webhookIssuesByGateway}</li>
                    <li>{overview.gatewayHealth.dataNotes.avgResolutionTime}</li>
                  </ul>
                </div>
              </div>
            </div>
          </section>
        </ReportSection>
      </section>
    </main>
  );
}
