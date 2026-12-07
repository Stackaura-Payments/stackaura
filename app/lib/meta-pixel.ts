"use client";

import { hasCookieConsent } from "./cookie-consent";

const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID;

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

export type MetaPixelParams = Record<string, string | number | boolean | string[] | undefined>;

export function trackMetaEvent(eventName: string, params?: MetaPixelParams) {
  if (typeof window === "undefined") return;
  if (!hasCookieConsent("marketing")) return;
  if (typeof window.fbq !== "function") return;
  if (!pixelId) return;

  if (params && Object.keys(params).length > 0) {
    window.fbq("trackSingle", pixelId, eventName, params);
    return;
  }

  window.fbq("trackSingle", pixelId, eventName);
}
