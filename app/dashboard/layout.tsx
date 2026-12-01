import { redirect } from "next/navigation";

import { getServerMe } from "../lib/auth";
import DashboardShell from "./dashboard-shell";
import SupportLauncher from "./support-launcher";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const me = await getServerMe();
  if (!me) redirect("/login");

  return (
    <DashboardShell userEmail={me.user.email} userId={me.user.id}>
      {children}
      <SupportLauncher />
    </DashboardShell>
  );
}
