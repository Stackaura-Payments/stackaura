import {
  PublicPageShell,
  cn,
  publicSectionLabelClass,
  siteSubtleSurfaceClass,
  publicSurfaceClass,
} from "../components/stackaura-ui";

const sections = [
  {
    title: "Cookies and your choices",
    body: "Essential cookies support sign-in, security and payment flows. Optional Google Analytics and Meta Pixel tracking loads only after you enable the relevant category. Choose Essential only, Accept all or Customize in the cookie banner. Reopen Cookie settings in the footer to change or withdraw permission. Your preference is stored locally in this browser for 180 days; withdrawing permission reloads the page and removes accessible analytics or marketing cookies for the disabled categories.",
  },
  {
    title: "Information we collect",
    body: "We may collect contact information, account information, technical usage data, and service-related information required to operate and secure our platform.",
  },
  {
    title: "How payment data is handled",
    body: "Payment data may flow through licensed payment providers and gateways connected through Stackaura. Stackaura operates the orchestration layer and does not directly process, hold, or settle customer funds.",
  },
  {
    title: "Infrastructure role",
    body: "Stackaura is a software infrastructure and orchestration layer. Stackaura does not directly process, hold, or settle customer funds; licensed payment providers process and settle payments.",
  },
  {
    title: "Security measures",
    body: "We use reasonable technical and organisational measures to protect information processed through our systems.",
  },
  {
    title: "Privacy contact",
    body: "For privacy enquiries, contact admin@stackaura.co.za.",
  },
];

export default function PrivacyPage() {
  return (
    <PublicPageShell
      eyebrow="Privacy policy"
      title="Privacy practices for Stackaura infrastructure and merchant services."
      description="Stackaura Payments (Pty) Ltd provides payment orchestration and infrastructure services for merchants, platforms, and developers. This page summarizes how we think about operational data, account information, and service security."
      aside={
        <div className={cn(publicSurfaceClass, "p-7")}>
          <div className={publicSectionLabelClass}>Scope</div>
          <div className="mt-4 text-sm leading-7 text-[#425466]">
            This summary covers the software, APIs, dashboards, and merchant-facing services made
            available by Stackaura.
          </div>
        </div>
      }
    >
      <section className={cn(publicSurfaceClass, "p-8 lg:p-10")}>
        <div className={publicSectionLabelClass}>Policy summary</div>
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
