import { redirect } from "next/navigation";

import { getServerMeSafe } from "../lib/auth";
import { buildSignupPlans, getServerPricing } from "../lib/pricing";
import SignupClient from "./signup-client";
import { parseRequestedPlanCode } from "../lib/requested-plan";

export default async function SignupPage({ searchParams }: {
  searchParams: Promise<{ plan?: string | string[] }>;
}) {
  const me = await getServerMeSafe();
  if (me) redirect(me.onboardingRequired ? "/onboarding" : "/dashboard");

  const pricing = await getServerPricing();
  const plans = buildSignupPlans(pricing);

  return <SignupClient plans={plans} initialRequestedPlan={parseRequestedPlanCode((await searchParams).plan)} />;
}
