import { redirect } from "next/navigation";
import { getSelectedMerchantWorkspace } from "../../console-data";
import IndividualVerificationForm from "../individual-form";

export default async function IndividualVerificationPage() {
  const workspace = await getSelectedMerchantWorkspace();
  if (!workspace) redirect("/login");
  if (!workspace.selectedMerchantId) redirect("/onboarding");

  return <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
    <h1 className="text-2xl font-semibold">Individual Verification</h1>
    <p className="console-muted mb-6 mt-3 text-sm">Verify your identity as the person representing your merchant workspace.</p>
    <IndividualVerificationForm merchantId={workspace.selectedMerchantId} canEdit={workspace.selectedMembership?.role === "OWNER"} />
  </div>;
}
