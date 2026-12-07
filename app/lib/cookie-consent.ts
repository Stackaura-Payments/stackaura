export const CONSENT_KEY = "stackaura.cookie-consent.v1";
export const CONSENT_EVENT = "stackaura:cookie-consent";
export const CONSENT_SETTINGS_EVENT = "stackaura:cookie-settings";
export const CONSENT_MAX_AGE = 180 * 24 * 60 * 60 * 1000;

export type CookieConsent = {
  version: 1;
  analytics: boolean;
  marketing: boolean;
  savedAt: number;
};

export function parseCookieConsent(raw: string | null, now = Date.now()): CookieConsent | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (value?.version !== 1 || typeof value.analytics !== "boolean" ||
        typeof value.marketing !== "boolean" || typeof value.savedAt !== "number" ||
        !Number.isFinite(value.savedAt) || value.savedAt > now || now - value.savedAt >= CONSENT_MAX_AGE) return null;
    return { version: 1, analytics: value.analytics, marketing: value.marketing, savedAt: value.savedAt };
  } catch {
    return null;
  }
}

let sessionConsent: string | null = null;

export function getConsentSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  if (sessionConsent) return sessionConsent;
  try {
    return window.localStorage.getItem(CONSENT_KEY) ?? sessionConsent;
  } catch {
    return sessionConsent;
  }
}

export function hasCookieConsent(category: "analytics" | "marketing") {
  return parseCookieConsent(getConsentSnapshot())?.[category] === true;
}

export function isOptionalCookie(name: string) {
  return /^(_ga(?:_|$)|_gid$|_gat(?:_|$)|_gcl_|_fbp$|_fbc$)/.test(name);
}

export function saveCookieConsent(analytics: boolean, marketing: boolean) {
  const previous = parseCookieConsent(getConsentSnapshot());
  const raw = JSON.stringify({ version: 1, analytics, marketing, savedAt: Date.now() });
  sessionConsent = raw;
  let persisted = false;
  try { window.localStorage.setItem(CONSENT_KEY, raw); persisted = true; } catch { /* Retain the choice for this page when storage is blocked. */ }
  const trackers = window as Window & { gtag?: (...args: unknown[]) => void; fbq?: (...args: unknown[]) => void };
  trackers.gtag?.("consent", "update", {
    analytics_storage: analytics ? "granted" : "denied",
    ad_storage: marketing ? "granted" : "denied",
    ad_user_data: marketing ? "granted" : "denied",
    ad_personalization: marketing ? "granted" : "denied",
  });
  trackers.fbq?.("consent", marketing ? "grant" : "revoke");
  window.dispatchEvent(new Event(CONSENT_EVENT));

  if (!analytics || !marketing) {
    const hostParts = window.location.hostname.split(".");
    const domains = ["", ...hostParts.map((_, index) => hostParts.slice(index).join(".")).filter((domain) => domain.includes("."))];
    for (const cookie of document.cookie.split(";")) {
      const name = cookie.split("=")[0].trim();
      if (!isOptionalCookie(name)) continue;
      if (analytics && !/^_fb[pc]$/.test(name)) continue;
      if (marketing && /^_fb[pc]$/.test(name)) continue;
      for (const domain of domains) {
        document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax${domain ? `; Domain=${domain}` : ""}`;
      }
    }
  }

  // A reload unloads third-party scripts that were already allowed in this page.
  if (persisted && ((previous?.analytics && !analytics) || (previous?.marketing && !marketing))) window.location.reload();
}
