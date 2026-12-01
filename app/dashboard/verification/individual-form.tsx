"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function IndividualVerificationForm({ merchantId, canEdit }: { merchantId: string; canEdit: boolean }) {
  const [sandbox, setSandbox] = useState(false);
  const [sandboxStatus, setSandboxStatus] = useState("");
  const [sandboxBusy, setSandboxBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const path = `/api/proxy/v1/merchants/${encodeURIComponent(merchantId)}/business-verification`;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const res = await fetch(path, { cache: "no-store", signal: controller.signal });
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!controller.signal.aborted) setSandbox(data.representativeSandboxAvailable === true);
      } catch {
        if (!controller.signal.aborted) setLoadFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [path]);

  async function representativeCheck(start: boolean) {
    if (sandboxBusy) return;
    setSandboxBusy(true);
    setSandboxStatus("");
    try {
      const res = await fetch(`${path}/representative-sandbox`, start ? {
        method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
      } : { cache: "no-store" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (start) {
        const url = new URL(data.url);
        if (url.origin !== "https://in.sumsub.com" || !url.pathname.startsWith("/websdk/p/")) throw new Error();
        window.location.assign(url.href);
      } else {
        const labels: Record<string, string> = {
          NOT_STARTED: "Not started", IN_PROGRESS: "In progress", PENDING: "Pending",
          SIMULATED_APPROVED: "Sandbox result: Approved", SIMULATED_REJECTED: "Sandbox result: Rejected",
        };
        setSandboxStatus(labels[data.status] ?? "Status unavailable");
      }
    } catch {
      setSandboxStatus("Sumsub Sandbox is unavailable. Try again shortly.");
    } finally {
      setSandboxBusy(false);
    }
  }
  return <section className="console-panel space-y-4 p-5 sm:p-6">
    {loading ? <p role="status">Checking identity verification availability…</p>
      : loadFailed ? <p role="alert">Couldn’t load identity verification. Refresh this page to retry.</p>
      : !canEdit ? <p>Only the workspace owner can start the representative identity check.</p>
      : !sandbox ? <p>Individual identity verification is not available for this workspace yet.</p>
      : <>
        <p className="console-muted text-sm">This Sumsub Sandbox test uses simulated results. Use sample data only.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={sandboxBusy} onClick={() => void representativeCheck(true)} className="console-button console-button-primary">Open Sumsub Sandbox</button>
          <button type="button" disabled={sandboxBusy} onClick={() => void representativeCheck(false)} className="console-button console-button-secondary">Refresh result</button>
        </div>
        <p role="status" className="text-sm">{sandboxStatus}</p>
      </>}
    <Link href="/dashboard/verification" className="console-button console-button-secondary inline-flex">Continue to Business Verification</Link>
  </section>;
}
