"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { useEffect, useState } from "react";

const resultLabels: Record<string, string> = {
          NOT_STARTED: "Not started", IN_PROGRESS: "In progress", PENDING: "Pending",
          APPROVED: "Live identity result: Approved", REJECTED: "Live identity result: Rejected",
          SIMULATED_APPROVED: "Sandbox result: Approved", SIMULATED_REJECTED: "Sandbox result: Rejected",
        };

export default function IndividualVerificationForm({ merchantId, canEdit }: { merchantId: string; canEdit: boolean }) {
  const [live, setLive] = useState(false);
  const [sandbox, setSandbox] = useState(false);
  const [liveApproved, setLiveApproved] = useState(false);
  const [liveStatus, setLiveStatus] = useState("");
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
        if (!controller.signal.aborted) {
          setSandbox(data.representativeSandboxAvailable === true);
          setLive(data.representativeLiveAvailable === true);
          if (data.representativeLiveAvailable === true && canEdit) {
            try {
              const result = await fetch(`${path}/representative-live`, { cache: "no-store", signal: controller.signal });
              if (!result.ok) throw new Error();
              const status = (await result.json()).status;
              if (!controller.signal.aborted) {
                setLiveApproved(status === "APPROVED");
                setLiveStatus(resultLabels[status] ?? "Status unavailable");
              }
            } catch {
              if (!controller.signal.aborted) setLiveStatus("Couldn’t load the live result. Select Refresh live result to retry.");
            }
          }
        }
      } catch {
        if (!controller.signal.aborted) setLoadFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [path, canEdit]);

  async function representativeCheck(start: boolean, real = false) {
    if (sandboxBusy) return;
    setSandboxBusy(true);
    (real ? setLiveStatus : setSandboxStatus)("");
    try {
      const res = await fetch(`${path}/representative-${real ? "live" : "sandbox"}`, start ? {
        method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
      } : { cache: "no-store" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (start) {
        const url = new URL(data.url);
        if (url.origin !== "https://in.sumsub.com" || !url.pathname.startsWith("/websdk/p/")) throw new Error();
        window.location.assign(url.href);
      } else {
        if (real) setLiveApproved(data.status === "APPROVED");
        (real ? setLiveStatus : setSandboxStatus)(resultLabels[data.status] ?? "Status unavailable");
      }
    } catch {
      (real ? setLiveStatus : setSandboxStatus)("Sumsub is unavailable. Try again shortly.");
    } finally {
      setSandboxBusy(false);
    }
  }
  if (liveApproved && live && canEdit && !loading && !loadFailed) {
    return (
      <section aria-labelledby="verification-progress" className="console-panel p-6 sm:p-9">
        <h2 id="verification-progress" className="text-2xl font-semibold">Onboarding progress</h2>
        <ol className="mt-8">
          <li className="relative flex gap-4 pb-8 after:absolute after:bottom-0 after:left-[17px] after:top-9 after:w-px after:bg-emerald-500/60 sm:gap-5">
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-[#c9f66b] text-[#10231f]">
              <Check size={20} strokeWidth={2.5} />
            </span>
            <div className="min-w-0 pt-0.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h3 className="text-lg font-semibold">Individual Verification</h3>
                <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-200">Approved</span>
              </div>
              <p className="console-muted mt-2 text-sm leading-6">Your ID and selfie checks passed.</p>
            </div>
          </li>
          <li className="flex gap-4 sm:gap-5">
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-emerald-600 dark:border-[#c9f66b]">
              <span className="size-2.5 rounded-full bg-emerald-600 dark:bg-[#c9f66b]" />
            </span>
            <div className="min-w-0 pt-0.5">
              <h3 className="text-lg font-semibold">Business Verification</h3>
              <p className="console-muted mt-2 text-sm leading-6">Continue to review or submit your registered business details.</p>
              <Link href="/dashboard/verification" className="console-button console-button-primary mt-5 inline-flex max-w-full items-center gap-2 text-sm">
                Continue to Business Verification <ArrowRight aria-hidden="true" size={17} className="shrink-0" />
              </Link>
            </div>
          </li>
        </ol>
      </section>
    );
  }

  return <section className="console-panel space-y-4 p-5 sm:p-6">
    {loading ? <p role="status">Checking identity verification availability…</p>
      : loadFailed ? <p role="alert">Couldn’t load identity verification. Refresh this page to retry.</p>
      : !canEdit ? <p>Only the workspace owner can start the representative identity check.</p>
      : !sandbox && !live ? <p>Individual identity verification is not available for this workspace yet.</p>
      : <>
        {live && <div className="space-y-3">
          <p className="console-muted text-sm">Live pilot: Sumsub will collect your identity document and a selfie for an identity and liveness check.</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={sandboxBusy} onClick={() => void representativeCheck(true, true)} className="console-button console-button-primary">Continue to live identity check</button>
            <button type="button" disabled={sandboxBusy} onClick={() => void representativeCheck(false, true)} className="console-button console-button-secondary">Refresh live result</button>
          </div>
          <p role="status" className="text-sm">{liveStatus}</p>
        </div>}
        {sandbox && <>
        <p className="console-muted text-sm">This Sumsub Sandbox test uses simulated results. Use sample data only.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={sandboxBusy} onClick={() => void representativeCheck(true)} className="console-button console-button-primary">Open Sumsub Sandbox</button>
          <button type="button" disabled={sandboxBusy} onClick={() => void representativeCheck(false)} className="console-button console-button-secondary">Refresh result</button>
        </div>
        </>}
        <p role="status" className="text-sm">{sandboxStatus}</p>
      </>}
    {!loading && !loadFailed && (!live || !canEdit) && (
      <Link href="/dashboard/verification" className="console-button console-button-secondary inline-flex">
        Continue to Business Verification
      </Link>
    )}
  </section>;
}
