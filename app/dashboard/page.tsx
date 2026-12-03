import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CreditCard, Link2, ShieldCheck } from "lucide-react";
import ApiKeyWelcome from "./api-key-welcome";
import MerchantSwitcher from "./merchant-switcher";
import { getMerchantGatewayConnections, getMerchantTestKeyEvidence, getSelectedMerchantWorkspace, getWorkspaceAnalytics } from "./console-data";
import { getFirstPaymentChecklist, providerSetupEvidence } from "../lib/first-payment-checklist";
import { cn, lightProductHeroClass, lightProductPanelClass, lightProductSectionEyebrowClass, lightProductStatusPillClass, publicSecondaryButtonClass } from "./console-ui";
import { formatCurrencyFromCents, formatDateTime, formatNumber, formatPercent, paymentStatusTone } from "./console-utils";

export default async function DashboardOverviewPage() {
  const workspace = await getSelectedMerchantWorkspace();
  if (!workspace) redirect("/login");

  // Scope the checklist to a workspace present in the authenticated memberships,
  // not a stale workspace cookie after a switch.
  const onboardingMerchantId = workspace.selectedMembership?.merchant.id === workspace.selectedMerchantId
    ? workspace.selectedMerchantId
    : null;
  const [analytics, gateways, testKey] = await Promise.all([
    getWorkspaceAnalytics(workspace.selectedMerchantId),
    getMerchantGatewayConnections(onboardingMerchantId),
    getMerchantTestKeyEvidence(onboardingMerchantId),
  ]);
  const provider = providerSetupEvidence(gateways);
  const onboarding = onboardingMerchantId ? getFirstPaymentChecklist({ provider, testKey, workspaceActive: workspace.isMerchantActive }) : [];
  const actions = [
    { title: "Connect gateway", detail: provider === "confirmed" ? "Review your configured providers" : "Manage payment providers", href: "/dashboard/gateways", icon: CreditCard },
    { title: "Create payment link", detail: "Create and share checkout", href: "/payment-links", icon: Link2 },
    { title: "Review verification", detail: "Check your onboarding progress", href: "/dashboard/verification/individual", icon: ShieldCheck },
  ];
  const metrics = [
    { label: "Volume", value: formatCurrencyFromCents(analytics.totalVolumeCents) },
    { label: "Successful", value: formatNumber(analytics.successfulPayments) },
    { label: "Failed", value: formatNumber(analytics.failedPayments) },
    { label: "Recovery", value: formatPercent(analytics.totalPayments ? analytics.recoveredPayments / analytics.totalPayments : 0) },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <section className={cn(lightProductHeroClass, "p-5 sm:p-7")}>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className={lightProductSectionEyebrowClass}>Overview</div>
            <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">Merchant workspace</h1>
            <p className="console-muted mt-2 text-sm">{workspace.selectedMerchantName}</p>
            <span className={cn(lightProductStatusPillClass(workspace.isMerchantActive ? "success" : "muted"), "mt-4 inline-flex")}>
              {workspace.isMerchantActive ? "Active workspace" : "Workspace inactive"}
            </span>
          </div>
          <div className="w-full lg:max-w-xs">
            <MerchantSwitcher memberships={workspace.memberships} selectedMerchantId={workspace.selectedMerchantId} />
          </div>
        </div>
      </section>

      {onboarding.length > 0 && (
        <section aria-labelledby="first-payment-checklist" className={cn(lightProductPanelClass, "p-5 sm:p-6")}>
          <div className={lightProductSectionEyebrowClass}>Onboarding</div>
          <h2 id="first-payment-checklist" className="mt-2 text-xl font-semibold">Set up your first payment</h2>
          <p className="console-muted mt-1 text-sm">Configure your workspace and test it before accepting real payments.</p>
          <ol className="mt-4 divide-y divide-[var(--console-border)]">
            {onboarding.map((step, index) => (
              <li key={step.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{index + 1}. {step.title}</h3>
                    <span className={lightProductStatusPillClass(step.tone)}>{step.status}</span>
                  </div>
                  <p className="console-muted mt-1 text-sm">{step.detail}</p>
                </div>
                <Link href={step.href} className={cn(publicSecondaryButtonClass, "shrink-0 self-start sm:self-auto")}>{step.action}</Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-labelledby="overview-actions" className="space-y-4">
        <h2 id="overview-actions" className="text-xl font-semibold">What would you like to do?</h2>
        <div className="grid gap-3 lg:grid-cols-3">
          {actions.map((action, index) => {
            const Icon = action.icon;
            return (
              <Link key={action.href} href={action.href} className={cn(lightProductPanelClass, "group flex min-w-0 items-center gap-4 p-5 transition-colors hover:border-[#c5f36b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c5f36b]")}>
                <span className="console-status console-status-success flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base font-semibold">{index + 1}</span>
                <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-[#c5f36b]" />
                <span className="min-w-0 flex-1"><span className="block font-semibold">{action.title}</span><span className="console-muted mt-1 block text-xs">{action.detail}</span></span>
                <ArrowRight aria-hidden="true" className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
              </Link>
            );
          })}
        </div>
      </section>

      <section aria-label="Payment metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.label} className={cn(lightProductPanelClass, "min-w-0 p-4 sm:p-5")}>
            <div className="console-muted text-xs uppercase tracking-wide">{metric.label}</div>
            <div className="mt-2 truncate text-xl font-semibold sm:text-2xl" title={metric.value}>{metric.value}</div>
          </div>
        ))}
      </section>

      <section className={cn(lightProductPanelClass, "p-5 sm:p-6")}>
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">Recent payments</h2><Link href="/dashboard/payments" className={publicSecondaryButtonClass}>View all</Link></div>
        <div className="mt-4 divide-y divide-[var(--console-border)]">
          {analytics.recentPayments.length ? analytics.recentPayments.slice(0, 3).map((payment) => (
            <div key={payment.reference} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0"><div className="truncate font-medium">{payment.reference}</div><div className="console-muted mt-1 text-xs">{payment.gatewayLabel} · {formatDateTime(payment.createdAt)}</div></div>
              <div className="flex items-center gap-3"><span className={lightProductStatusPillClass(paymentStatusTone(payment.status))}>{payment.status}</span><span className="font-semibold">{formatCurrencyFromCents(payment.amountCents)}</span></div>
            </div>
          )) : <div className="console-muted py-4 text-sm">Your payments will appear here.</div>}
        </div>
      </section>

      <ApiKeyWelcome merchantId={workspace.selectedMerchantId} merchantName={workspace.selectedMembership?.merchant.name || null} merchantIsActive={workspace.selectedMembership?.merchant.isActive ?? false} />
    </div>
  );
}
