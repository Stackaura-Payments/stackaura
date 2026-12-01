"use client";


import Link from "next/link";
import { MessageCircle } from "lucide-react";

export default function SupportLauncher() {
  return (
    <div className="shopify-embedded-shell">
      <button type="button" popoverTarget="dashboard-support-popover" aria-label="Customer support"
        className="fixed bottom-5 left-5 z-40 grid size-12 place-items-center rounded-full rounded-bl-lg bg-[#176b56] text-white shadow-lg hover:bg-[#125744] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-500 sm:bottom-6 sm:left-6">
        <MessageCircle size={23} aria-hidden="true" />
      </button>
      <section id="dashboard-support-popover" popover="auto" aria-labelledby="dashboard-support-title"
        className="fixed inset-auto bottom-20 left-5 m-0 w-[min(23rem,calc(100vw-2.5rem))] rounded-2xl border border-[var(--shopify-border)] bg-[var(--shopify-surface)] p-5 text-[var(--shopify-text)] shadow-xl sm:left-6">
        <div className="flex items-center justify-between gap-4">
          <h2 id="dashboard-support-title" className="font-semibold">Customer support</h2>
          <button type="button" popoverTarget="dashboard-support-popover" popoverTargetAction="hide"
            className="min-h-9 text-sm text-[var(--shopify-muted)]">Close</button>
        </div>
        <p className="mt-1 text-sm text-[var(--shopify-muted)]">Chat with Stackaura Assistant or contact our support team.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          <Link href="/dashboard/support" onClick={(event) => event.currentTarget.closest("section")?.hidePopover()} className="rounded-full bg-[#176b56] px-4 py-2 text-white">Open support chat</Link>
          <a href="mailto:wesupport@stackaura.co.za" className="text-[var(--shopify-link)] underline">Email support</a>
        </div>
      </section>
    </div>
  );
}
