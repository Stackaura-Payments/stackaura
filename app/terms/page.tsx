import {
  PublicPageShell,
  cn,
  publicSectionLabelClass,
  siteSubtleSurfaceClass,
  publicSurfaceClass,
} from "../components/stackaura-ui";

const sections = [
  {
    title: "Service scope",
    body: "These Terms govern access to and use of software, APIs, dashboards, and related services made available by Stackaura Payments (Pty) Ltd.",
  },
  {
    title: "Platform dependencies",
    body: "Stackaura provides payment orchestration and infrastructure software. Service availability may depend on licensed payment providers, third-party gateways, and supporting integrations.",
  },
  {
    title: "Payment provider responsibility",
    body: "Stackaura is a software infrastructure and orchestration layer. Stackaura does not directly process, hold, or settle customer funds; licensed payment providers process and settle payments.",
  },
  {
    title: "Merchant plans and fees",
    body: "Your merchant agreement and accepted written quote set your Stackaura plan, software fees, billing terms and notice for fee changes. Selecting a plan at signup is a request. The quoted fees apply once you accept them and the agreed billing start conditions are met. Your payment provider charges its own fees separately under your agreement with that provider.",
  },
  {
    title: "Refunds and chargebacks",
    body: "Customers should contact the merchant about a purchase or refund. The merchant handles the customer request and submits any eligible refund through the original payment provider’s process. For chargebacks and other payment disputes, the merchant responds to the provider and supplies evidence within the provider’s deadlines. The provider handles the payment-side process with the relevant bank or network.",
  },
  {
    title: "Delayed payouts and failed payments",
    body: "Contact the provider that processed the payment for payout timing, holds, missing settlements or provider declines. Contact Stackaura Support for checkout, API or routing errors, or when the provider’s status differs from the Stackaura dashboard. If a payment is pending or its outcome is unclear, confirm its status before retrying to avoid a duplicate charge.",
  },
  {
    title: "User responsibilities",
    body: "Users are responsible for lawful use of the platform and for ensuring that submitted business, payment, and customer information is accurate.",
  },
  {
    title: "Access controls",
    body: "Stackaura may suspend or limit access where necessary for security, fraud prevention, abuse prevention, or legal compliance.",
  },
];

export default function TermsPage() {
  return (
    <PublicPageShell
      eyebrow="Terms of service"
      title="Operational terms for Stackaura dashboards, APIs, and payment tooling."
      description="These terms summarize the baseline rules that govern access to Stackaura software, orchestration infrastructure, dashboards, and related developer services."
      aside={
        <div className={cn(publicSurfaceClass, "p-7")}>
          <div className={publicSectionLabelClass}>Contact</div>
          <div className="mt-4 text-2xl font-semibold tracking-tight text-[#0a2540]">
            admin@stackaura.co.za
          </div>
          <p className="mt-4 text-sm leading-6 text-[#425466]">
            Use this address for questions about service access, legal terms, or commercial use.
          </p>
          <p className="mt-4 text-sm leading-6 text-[#425466]">
            For technical payment issues, email{" "}
            <a className="underline underline-offset-2" href="mailto:wesupport@stackaura.co.za">
              wesupport@stackaura.co.za
            </a>{" "}
            with the Stackaura payment reference and provider reference, if available.
          </p>
        </div>
      }
    >
      <section className={cn(publicSurfaceClass, "p-8 lg:p-10")}>
        <div className={publicSectionLabelClass}>Terms summary</div>
        <div className="mt-6 grid gap-4">
          {sections.map((section) => (
            <div key={section.title} className={cn(siteSubtleSurfaceClass, "p-6")}>
              <div className="text-lg font-semibold tracking-tight text-[#0a2540]">
                {section.title}
              </div>
              <p className="mt-3 text-sm leading-7 text-[#425466]">{section.body}</p>
            </div>
          ))}
        </div>
      </section>
    </PublicPageShell>
  );
}
