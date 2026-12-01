"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const resultLabels: Record<string, string> = {
          NOT_STARTED: "Not started", IN_PROGRESS: "In progress", PENDING: "Pending",
          APPROVED: "Live identity result: Approved", REJECTED: "Live identity result: Rejected",
          SIMULATED_APPROVED: "Sandbox result: Approved", SIMULATED_REJECTED: "Sandbox result: Rejected",
        };

export default function IndividualVerificationForm({ merchantId, canEdit }: { merchantId: string; canEdit: boolean }) {
  const [live, setLive] = useState(false);
  const [sandbox, setSandbox] = useState(false);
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
          if (data.representativeLiveAvailable === true && canEdit &&
              new URLSearchParams(window.location.search).get("sumsubReturn") === "1") {
            try {
              const result = await fetch(`${path}/representative-live`, { cache: "no-store", signal: controller.signal });
              if (!result.ok) throw new Error();
              const status = (await result.json()).status;
              if (!controller.signal.aborted) setLiveStatus(resultLabels[status] ?? "Status unavailable");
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
        (real ? setLiveStatus : setSandboxStatus)(resultLabels[data.status] ?? "Status unavailable");
      }
    } catch {
      (real ? setLiveStatus : setSandboxStatus)("Sumsub is unavailable. Try again shortly.");
    } finally {
      setSandboxBusy(false);
    }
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
    <Link href="/dashboard/verification" className="console-button console-button-secondary inline-flex">Continue to Business Verification</Link>
  </section>;
}
