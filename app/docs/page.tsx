import ContactSalesLink from "../components/contact-sales-link";
import {
  PublicPageShell,
  cn,
  publicCodePanelClass,
  sitePrimaryButtonClass,
  publicSectionLabelClass,
  siteSecondaryButtonClass,
  siteSubtleSurfaceClass,
  publicSurfaceClass,
} from "../components/stackaura-ui";
import {
  gatewayCapabilityDisclosures,
  gatewayCapabilityMatrix,
} from "../lib/gateway-capabilities";

export default function DocsPage() {
  const baseUrl = process.env.NEXT_PUBLIC_CHECKOUT_API_BASE_URL;

  return (
    <PublicPageShell
      eyebrow="Developer infrastructure"
      title="Build on Stackaura with one integration for multiple gateways."
      description="Use Stackaura APIs to create payments, route and recover transactions, activate merchants, issue API keys, and track webhook deliveries from one orchestration layer."
      actions={
        <>
          {baseUrl ? (
            <a
              href={`${baseUrl}/docs`}
              target="_blank"
              rel="noreferrer"
              className={sitePrimaryButtonClass}
            >
              View API reference
            </a>
          ) : (
            <ContactSalesLink
              className={sitePrimaryButtonClass}
              trackingParams={{ surface: "docs_hero", cta_label: "request_api_access" }}
            >
              Request API access
            </ContactSalesLink>
          )}
          <ContactSalesLink
            className={siteSecondaryButtonClass}
            trackingParams={{ surface: "docs_hero", cta_label: "contact_sales" }}
          >
            Contact sales
          </ContactSalesLink>
        </>
      }
      aside={
        <div className={publicCodePanelClass}>
          <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#c5f273]">
            Quick start
          </div>
          <p className="mt-3 text-sm leading-6 text-[#dce9e2]">
            In Merchant Console → API keys, copy a Stackaura merchant key for
            the environment you&apos;re calling: <code>ck_live_</code> for live
            or <code>ck_test_</code> for test. Do not use a payment provider
            credential here.
          </p>
          <pre className="mt-4 overflow-x-auto text-sm leading-7 text-[#dce9e2]">
{`curl -X POST https://api.stackaura.co.za/v1/payments \\
  -H "Authorization: Bearer ck_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "amountCents": 9900,
    "currency": "ZAR",
    "reference": "ORDER-123"
  }'`}
          </pre>
          <div className="mt-6 border-t border-white/15 pt-4">
            <h2 id="test-api-key" className="scroll-mt-24 text-sm font-semibold text-[#dce9e2]">Check a test key without creating a payment</h2>
            <p className="mt-2 text-sm leading-6 text-[#dce9e2]">
              Use a <code>ck_test_</code> key and the HTTPS test API base URL provided for your
              workspace. If you don&apos;t have a test URL, ask Stackaura support before running
              this example. This request lists up to one payment and does not create or charge one.
            </p>
            <pre className="mt-3 overflow-x-auto text-sm leading-7 text-[#dce9e2]">
              {`curl --fail-with-body "https://YOUR-STACKAURA-TEST-HOST/v1/payments?limit=1" \\
  -H "Authorization: Bearer ck_test_REPLACE_WITH_YOUR_TEST_KEY"`}
            </pre>
          </div>
        </div>
      }
    >
      <section className="grid gap-6 xl:grid-cols-3">
        <div className={cn(publicSurfaceClass, "p-7")}>
          <div className={publicSectionLabelClass}>Payments</div>
          <pre className="mt-4 overflow-auto text-sm leading-7 text-[#425466]">
{`POST /v1/payments/intents
POST /v1/payments
GET  /v1/payments/:reference
POST /v1/payments/:reference/failover`}
          </pre>
        </div>

        <div className={cn(publicSurfaceClass, "p-7")}>
          <div className={publicSectionLabelClass}>Webhooks & Billing</div>
          <pre className="mt-4 overflow-auto text-sm leading-7 text-[#425466]">
{`GET  /v1/webhooks/endpoints/:id/deliveries
POST /v1/webhooks/deliveries/:id/retry
GET  /v1/payments/subscriptions`}
          </pre>
        </div>

        <div className={cn(publicSurfaceClass, "p-7")}>
          <div className={publicSectionLabelClass}>Developer operations</div>
          <ul className="mt-4 space-y-3 text-sm leading-7 text-[#425466]">
            <li>Issue merchant API keys for test and live environments.</li>
            <li>Launch hosted checkout and payment link flows from one backend.</li>
            <li>Track fallback, delivery retries, and routing visibility across payment rails.</li>
          </ul>
        </div>
      </section>

      <section className={cn(publicSurfaceClass, "p-8 lg:p-10")}>
        <div className={publicSectionLabelClass}>Current gateway capability matrix</div>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#0a2540] sm:text-4xl">
          Merchant-facing capabilities across current live rails.
        </h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-[#425466]">
          This matrix reflects the current merchant-facing Stackaura surface. It is intentionally
          narrower than the long-term roadmap so merchants only see capabilities that are ready to
          use today.
        </p>

        <div className="mt-8 grid gap-4 xl:grid-cols-3">
          {gatewayCapabilityMatrix.map((gateway) => (
            <div key={gateway.gateway} className={cn(siteSubtleSurfaceClass, "p-6")}>
              <div className="flex items-center justify-between gap-3">
                <div className="text-2xl font-semibold tracking-tight text-[#0a2540]">
                  {gateway.gateway}
                </div>
                <span className="rounded-full border border-emerald-300/70 bg-emerald-50/82 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-emerald-700">
                  {gateway.railStatus}
                </span>
              </div>

              <div className="mt-5 space-y-3 text-sm leading-7 text-[#425466]">
                {[
                  ["Hosted checkout", gateway.hostedCheckout],
                  ["Explicit selection", gateway.explicitSelection],
                  ["Auto routing", gateway.autoRouting],
                  ["Fallback", gateway.fallback],
                  ["Status handling", gateway.statusHandling],
                  ["Refunds", gateway.refunds],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-start justify-between gap-4 border-b border-white/35 pb-3 last:border-b-0 last:pb-0">
                    <span className="font-medium text-[#0a2540]">{label}</span>
                    <span className="text-right">{value}</span>
                  </div>
                ))}
              </div>

              <p className="mt-5 text-sm leading-7 text-[#425466]">{gateway.note}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {gatewayCapabilityDisclosures.map((item) => (
            <div key={item} className={cn(siteSubtleSurfaceClass, "p-5 text-sm leading-7 text-[#425466]")}>
              {item}
            </div>
          ))}
        </div>
      </section>

      <section className={cn(publicSurfaceClass, "p-8 lg:p-10")}>
        <div className={publicSectionLabelClass}>What Stackaura offers</div>
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {[
            "Payment creation, routing, and recovery",
            "Gateway fallback and routing visibility",
            "Webhook delivery infrastructure",
            "Merchant operations and dashboard tooling",
            "Recurring billing foundations",
          ].map((item) => (
            <div key={item} className={cn(siteSubtleSurfaceClass, "p-5 text-sm leading-6 text-[#425466]")}>
              {item}
            </div>
          ))}
        </div>
      </section>
    </PublicPageShell>
  );
}
