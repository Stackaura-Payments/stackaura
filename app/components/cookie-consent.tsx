"use client";

import Link from "next/link";
import { GoogleAnalytics } from "@next/third-parties/google";
import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CONSENT_EVENT, CONSENT_KEY, CONSENT_MAX_AGE, CONSENT_SETTINGS_EVENT, getConsentSnapshot, parseCookieConsent, saveCookieConsent } from "../lib/cookie-consent";
import { GA_MEASUREMENT_ID } from "../lib/google-analytics-config";
import GoogleAnalyticsRouteTracker from "./google-analytics-route-tracker";
import MetaPixel from "./meta-pixel";

function subscribe(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === CONSENT_KEY || event.key === null) {
      // Unload previously allowed trackers when another tab withdraws consent.
      window.location.reload();
    }
  };
  window.addEventListener(CONSENT_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CONSENT_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

export function CookieSettingsButton() {
  return <button type="button" onClick={() => window.dispatchEvent(new Event(CONSENT_SETTINGS_EVENT))} className="cursor-pointer hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c5f273]">Cookie settings</button>;
}

export default function CookieConsentControls() {
  const snapshot = useSyncExternalStore(subscribe, getConsentSnapshot, () => null);
  const consent = parseCookieConsent(snapshot);
  const savedAt = consent?.savedAt;
  const [editing, setEditing] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (editing) heading.current?.focus();
  }, [editing]);

  useEffect(() => {
    const open = () => {
      const current = parseCookieConsent(getConsentSnapshot());
      setAnalytics(current?.analytics ?? false);
      setMarketing(current?.marketing ?? false);
      setCustomizing(true);
      setEditing(true);
    };
    window.addEventListener(CONSENT_SETTINGS_EVENT, open);
    return () => window.removeEventListener(CONSENT_SETTINGS_EVENT, open);
  }, []);

  useEffect(() => {
    if (!savedAt) return;
    const expire = () => {
      if (Date.now() - savedAt >= CONSENT_MAX_AGE) window.location.reload();
    };
    const interval = window.setInterval(expire, 60_000);
    window.addEventListener("focus", expire);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", expire);
    };
  }, [savedAt]);

  const save = (allowAnalytics: boolean, allowMarketing: boolean) => {
    saveCookieConsent(allowAnalytics, allowMarketing);
    setEditing(false);
    setCustomizing(false);
  };
  const buttonClass = "min-h-11 rounded-xl border border-[#6b8d80] px-4 py-2 text-sm font-semibold transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c5f273]";

  return <>
    {consent?.analytics && GA_MEASUREMENT_ID && <><GoogleAnalytics gaId={GA_MEASUREMENT_ID} /><Suspense fallback={null}><GoogleAnalyticsRouteTracker /></Suspense></>}
    {consent?.marketing && <MetaPixel />}
    {(!consent || editing) && <section aria-label="Cookie preferences" className="fixed bottom-4 left-4 right-4 z-[200] max-h-[85dvh] overflow-y-auto rounded-2xl border border-[#6b8d80] bg-[#102824] p-5 text-[#edf5f0] shadow-2xl sm:right-auto sm:max-w-xl sm:p-6">
      <h2 ref={heading} tabIndex={-1} className="text-lg font-semibold outline-none">Your cookie choices</h2>
      <p className="mt-2 text-sm leading-6 text-[#c2d4cb]">Essential cookies keep sign-in and payments working. With your permission, we also use Google Analytics to understand site usage and Meta Pixel for marketing. <Link href="/privacy" className="underline underline-offset-4 hover:text-white">Privacy policy</Link></p>
      {customizing && <fieldset className="my-4 space-y-3 rounded-xl border border-[#37574e] p-4">
        <legend className="px-1 text-sm font-semibold">Choose optional cookies</legend>
        <div className="flex justify-between gap-3 text-sm"><span>Essential</span><span className="text-[#c5f273]">Always on</span></div>
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-sm"><span>Analytics<span className="block text-xs text-[#c2d4cb]">Understand visits and improve the website.</span></span><input type="checkbox" checked={analytics} onChange={(event) => setAnalytics(event.target.checked)} className="size-5 accent-[#c5f273]" /></label>
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-sm"><span>Marketing<span className="block text-xs text-[#c2d4cb]">Measure campaigns with Meta Pixel.</span></span><input type="checkbox" checked={marketing} onChange={(event) => setMarketing(event.target.checked)} className="size-5 accent-[#c5f273]" /></label>
      </fieldset>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => save(false, false)} className={buttonClass}>Essential only</button>
        <button type="button" onClick={() => save(true, true)} className={buttonClass}>Accept all</button>
        {customizing ? <button type="button" onClick={() => save(analytics, marketing)} className={`${buttonClass} border-[#c5f273] bg-[#c5f273] text-[#102824] hover:bg-[#d5ff91]`}>Save choices</button> : <button type="button" onClick={() => setCustomizing(true)} className={buttonClass}>Customize</button>}
      </div>
      <p className="mt-3 text-xs leading-5 text-[#c2d4cb]">Change your choice anytime using Cookie settings in the footer. We remember it in this browser for 180 days.</p>
    </section>}
  </>;
}
