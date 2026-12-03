"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { cn, lightProductInputClass, lightProductPanelClass, lightProductStatusPillClass, publicPrimaryButtonClass, publicSecondaryButtonClass } from "../console-ui";
import { type ApiEnv, type ApiKeyRow, extractApiKeySecret, getErrorMessage, isRecord, parseApiKeys, resolveEnv } from "../../lib/api-keys";

export default function ApiKeysPage() {
  const searchParams = useSearchParams();
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [env, setEnv] = useState<ApiEnv>("test");
  const [rows, setRows] = useState<ApiKeyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [label, setLabel] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [createdEnv, setCreatedEnv] = useState<ApiEnv>("test");
  const query = searchParams.get("q")?.trim().toLowerCase() || "";
  const visibleRows = rows.filter((key) => resolveEnv(key) === env && [key.label, key.prefix, key.last4].join(" ").toLowerCase().includes(query));

  async function loadKeys(id: string) {
    const response = await fetch(`/api/proxy/v1/merchants/${id}/api-keys`, { credentials: "include", cache: "no-store" });
    if (!response.ok) throw new Error("Could not load API keys. Please refresh.");
    setRows(parseApiKeys(await response.json()).items);
  }

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const response = await fetch("/api/active-merchant", { credentials: "include", cache: "no-store" });
        if (!response.ok) throw new Error("Could not load your workspace.");
        const data: unknown = await response.json();
        if (!isRecord(data) || typeof data.merchantId !== "string" || !data.merchantId) throw new Error("Select a workspace to manage API keys.");
        if (!active) return;
        setMerchantId(data.merchantId);
        await loadKeys(data.merchantId);
      } catch (error) {
        if (active) setErr(getErrorMessage(error, "Could not load API keys."));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  async function refresh() {
    if (!merchantId) return;
    setLoading(true);
    setErr(null);
    try { await loadKeys(merchantId); }
    catch (error) { setErr(getErrorMessage(error, "Could not refresh API keys.")); }
    finally { setLoading(false); }
  }

  async function createKey() {
    if (!merchantId || !label.trim() || creating || secret) return;
    setCreating(true);
    setErr(null);
    setNotice(null);
    const environment = env;
    try {
      const response = await fetch(`/api/proxy/v1/merchants/${merchantId}/api-keys`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: label.trim(), environment }),
      });
      if (!response.ok) throw new Error("Could not create the API key. Please try again.");
      const value = extractApiKeySecret(await response.json());
      setSecret(value);
      setCopied(false);
      setCreatedEnv(environment);
      setLabel("");
      setNotice(value ? null : "Key created, but no secret was returned. If you need the full key, revoke this key and create another.");
      try { await loadKeys(merchantId); }
      catch { setErr("Key created, but the list could not refresh. Save your secret before refreshing."); }
    } catch (error) { setErr(getErrorMessage(error, "Could not create the API key.")); }
    finally { setCreating(false); }
  }

  async function copySecret() {
    if (!secret) return;
    try { await navigator.clipboard.writeText(secret); setCopied(true); }
    catch { setErr("Copy failed. Select the secret below and copy it manually."); }
  }

  async function revokeKey(id: string) {
    if (!merchantId || !confirm("Revoke this API key? Apps using it will stop working. This cannot be undone.")) return;
    setErr(null);
    try {
      const response = await fetch(`/api/proxy/v1/merchants/${merchantId}/api-keys/${id}/revoke`, { method: "POST", credentials: "include" });
      if (!response.ok) throw new Error("Could not revoke the key.");
      await loadKeys(merchantId);
    } catch (error) { setErr(getErrorMessage(error, "Could not revoke the key.")); }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <header><h1 className="text-3xl font-semibold">API keys</h1><p className="console-muted mt-2 text-sm">Create a key and save your secret once.</p></header>
      <section aria-labelledby="create-key-title" className={cn(lightProductPanelClass, "p-5 sm:p-6")}>
        <h2 id="create-key-title" className="text-xl font-semibold">Create API key</h2>
        <form className="mt-4 grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_180px_auto]" onSubmit={(event) => { event.preventDefault(); void createKey(); }}>
          <label className="block text-sm">Key label<input required maxLength={100} className={cn(lightProductInputClass, "mt-2 w-full")} placeholder="e.g. Checkout integration" value={label} onChange={(event) => setLabel(event.target.value)} disabled={creating || !!secret} /></label>
          <label className="block text-sm">Environment<select className={cn(lightProductInputClass, "mt-2 w-full")} value={env} onChange={(event) => setEnv(event.target.value as ApiEnv)} disabled={creating}><option value="test">Test</option><option value="live">Live</option></select></label>
          <button className={cn(publicPrimaryButtonClass, "disabled:opacity-50")} disabled={!merchantId || !label.trim() || creating || !!secret}>{creating ? "Creating…" : "+ Create key"}</button>
        </form>
      </section>
      {err ? <div role="alert" className="rounded-xl border border-rose-400/50 p-4 text-sm">{err}</div> : null}
      {notice ? <div role="status" className={cn(lightProductPanelClass, "p-4 text-sm")}>{notice}</div> : null}
      {secret ? <section aria-labelledby="new-secret-title" className={cn(lightProductPanelClass, "border border-[#c5f36b] p-5 sm:p-6")}>
        <div role="status"><h2 id="new-secret-title" className="text-xl font-semibold">API key created · {createdEnv === "test" ? "Test" : "Live"}</h2><p className="console-muted mt-1 text-sm">Copy and save your secret now. It cannot be shown again.</p></div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row"><input aria-label="New API key secret" readOnly value={secret} onFocus={(event) => event.target.select()} className={cn(lightProductInputClass, "min-w-0 flex-1 font-mono text-sm")} /><button className={publicPrimaryButtonClass} onClick={() => void copySecret()}>{copied ? "Copied" : "Copy secret"}</button></div>
        <button className={cn(publicSecondaryButtonClass, "mt-4")} onClick={() => { if (copied || confirm("Have you saved this secret? It cannot be shown again.")) { setSecret(null); setCopied(false); } }}>Done — I saved it</button>
      </section> : null}
      <section className={cn(lightProductPanelClass, "overflow-hidden")}>
        <div className="flex flex-wrap items-center justify-between gap-3 p-5"><h2 className="text-xl font-semibold">Your keys <span className="console-muted text-sm">· {env} ({visibleRows.length})</span></h2><button className={publicSecondaryButtonClass} onClick={() => void refresh()} disabled={loading || !merchantId}>{loading ? "Loading…" : "Refresh"}</button></div>
        <div className="divide-y divide-[var(--console-border)]">
          {loading ? <p className="console-muted p-5">Loading keys…</p> : !visibleRows.length ? <p className="console-muted p-5">{query ? "No matching keys." : "No keys in this environment yet."}</p> : visibleRows.map((key) => <div key={key.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0"><div className="font-medium">{key.label}</div><code className="console-muted mt-1 block break-all text-xs">{key.prefix || "ck"}_••••••••_{key.last4 || "????"}</code><div className="console-muted mt-1 text-xs">Created {new Date(key.createdAt).toLocaleDateString()}</div></div>
            <div className="flex items-center gap-3"><span className={lightProductStatusPillClass(key.revokedAt ? "muted" : "success")}>{key.revokedAt ? "Revoked" : "Active"}</span><button className={cn(publicSecondaryButtonClass, "disabled:opacity-50")} disabled={!!key.revokedAt} onClick={() => void revokeKey(key.id)}>Revoke</button></div>
          </div>)}
        </div>
      </section>
    </div>
  );
}
