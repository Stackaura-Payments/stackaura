import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Bell, KeyRound, ShieldCheck } from "lucide-react";
import { cn, lightProductHeroClass, lightProductPanelClass, lightProductSectionEyebrowClass, lightProductStatusPillClass } from "../console-ui";
import { getMerchantApiKeys, getMerchantGatewayConnections, getMerchantSupportOverview, getSelectedMerchantWorkspace } from "../console-data";
import { formatNumber, formatPlanLabel } from "../console-utils";
import ProfileSettingsCard from "../profile-settings-card";

export default async function DashboardSettingsPage() {
  const workspace = await getSelectedMerchantWorkspace();
  if (!workspace) redirect("/login");

  const [apiKeys, gateways, supportOverview] = await Promise.all([
    getMerchantApiKeys(workspace.selectedMerchantId).catch(() => null),
    getMerchantGatewayConnections(workspace.selectedMerchantId).catch(() => null),
    getMerchantSupportOverview(workspace.selectedMerchantId).catch(() => null),
  ]);
  const connectedGateways = gateways?.filter((gateway) => gateway.connected).length;
  const activeKeys = apiKeys?.filter((key) => !key.revokedAt).length;
  const settingsLinks = [
    { href: "/dashboard/api-keys", icon: KeyRound, label: "Security", detail: activeKeys === undefined ? "Manage developer keys" : `${formatNumber(activeKeys)} active API ${activeKeys === 1 ? "key" : "keys"}` },
    { href: "/dashboard/verification/individual", icon: ShieldCheck, label: "Verification", detail: supportOverview?.merchantContext.onboarding.status || "Review your progress" },
    { href: "/dashboard/gateways", icon: ArrowRight, label: "Gateway connections", detail: connectedGateways === undefined ? "Manage payment providers" : `${formatNumber(connectedGateways)} connected` },
    { href: "/dashboard/support", icon: Bell, label: "Notifications and support", detail: "View alerts and conversations" },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <section className={cn(lightProductHeroClass, "p-5 sm:p-7")}>
        <div className={lightProductSectionEyebrowClass}>Settings</div>
        <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">Workspace and operator</h1>
        <p className="console-muted mt-2 text-sm">Your merchant workspace and your personal profile in one place.</p>
      </section>

      <section aria-label="Workspace and operator" className="grid gap-4 lg:grid-cols-2">
        <div id="workspace" className={cn(lightProductPanelClass, "scroll-mt-28 p-5 sm:p-6")}>
          <div className={lightProductSectionEyebrowClass}>Workspace</div>
          <h2 className="mt-3 break-words text-2xl font-semibold">{workspace.selectedMerchantName}</h2>
          <p className="console-muted mt-1 break-all text-sm">{workspace.selectedMerchantEmail}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className={lightProductStatusPillClass(workspace.isMerchantActive ? "success" : "muted")}>{workspace.isMerchantActive ? "Active" : "Inactive"}</span>
            <span className={lightProductStatusPillClass("muted")}>{formatPlanLabel(workspace.selectedPlan.code)} plan</span>
          </div>
          <div className="console-muted mt-6 border-t border-[var(--console-border)] pt-4 text-sm">
            Merchant account · Your role: {workspace.selectedMembership?.role || "Member"}
          </div>
        </div>

        <div id="profile" className={cn(lightProductPanelClass, "scroll-mt-28 p-5 sm:p-6")}>
          <div className={lightProductSectionEyebrowClass}>Signed-in operator</div>
          <h2 className="mt-3 text-2xl font-semibold">Your profile</h2>
          <ProfileSettingsCard userId={workspace.me.user.id} userEmail={workspace.me.user.email} role={workspace.selectedMembership?.role || "Workspace operator"} isMerchantActive={workspace.isMerchantActive} />
        </div>
      </section>

      <section aria-label="More settings" className={cn(lightProductPanelClass, "p-5 sm:p-6")}>
        <h2 className="text-xl font-semibold">More settings</h2>
        <div className="mt-4 divide-y divide-[var(--console-border)]">
          {settingsLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="group flex min-h-16 items-center gap-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c5f36b]">
                <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-[#c5f36b]" />
                <span className="min-w-0 flex-1"><span className="block font-semibold">{item.label}</span><span className="console-muted mt-1 block text-xs">{item.detail}</span></span>
                <ArrowRight aria-hidden="true" className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
