"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function SupportLauncher() {
  const [open, setOpen] = useState(false);
  const launcherRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !launcherRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function dismissWithEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) {
        setOpen(false);
        if (launcherRef.current?.contains(document.activeElement)) {
          toggleRef.current?.focus();
        }
      }
    }

    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("keydown", dismissWithEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("keydown", dismissWithEscape);
    };
  }, [open]);

  return (
    <div className="shopify-embedded-shell">
      <div ref={launcherRef} className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-5 z-40 sm:bottom-6 sm:left-6">
        <button ref={toggleRef} type="button" aria-label="Customer support" aria-expanded={open}
          aria-controls="dashboard-support-panel" onClick={() => setOpen(!open)}
          className="grid size-12 touch-manipulation place-items-center rounded-full rounded-bl-lg bg-[#176b56] text-white shadow-lg hover:bg-[#125744] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-500">
          <MessageCircle size={23} aria-hidden="true" />
        </button>
        <section id="dashboard-support-panel" hidden={!open} aria-labelledby="dashboard-support-title"
          className="absolute bottom-full left-0 mb-3 w-[min(23rem,calc(100vw-3rem))] rounded-2xl border border-[var(--shopify-border)] bg-[var(--shopify-surface)] px-5 pb-5 pt-3 text-[var(--shopify-text)] shadow-xl">
          <div className="flex items-center justify-between gap-4">
            <h2 id="dashboard-support-title" className="font-semibold">Customer support</h2>
            <button type="button" onClick={() => {
              setOpen(false);
              toggleRef.current?.focus();
            }} className="min-h-11 min-w-11 touch-manipulation rounded-lg px-2 text-sm text-[var(--shopify-text)] hover:bg-[var(--shopify-border)] focus-visible:outline-2 focus-visible:outline-emerald-500">
              Close
            </button>
          </div>
          <p className="mt-1 text-sm text-[var(--shopify-muted)]">Chat with Stackaura Assistant or contact our support team.</p>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
            <Link href="/dashboard/support" onClick={() => setOpen(false)} className="rounded-full bg-[#176b56] px-4 py-2 text-white">Open support chat</Link>
            <a href="mailto:wesupport@stackaura.co.za" className="text-[var(--shopify-link)] underline">Email support</a>
          </div>
        </section>
      </div>
    </div>
  );
}
