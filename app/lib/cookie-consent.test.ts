import assert from "node:assert/strict";
import test from "node:test";
import { CONSENT_MAX_AGE, parseCookieConsent, isOptionalCookie } from "./cookie-consent.ts";

const now = 1_800_000_000_000;
const choice = (overrides = {}) => JSON.stringify({ version: 1, analytics: false, marketing: false, savedAt: now, ...overrides });

test("no choice, malformed or unsupported choices never permit optional tracking", () => {
  for (const raw of [null, "", "invalid", "null", "{}", choice({ version: 2 }), choice({ analytics: "true" }), choice({ marketing: 1 }), choice({ savedAt: "today" })]) {
    assert.equal(parseCookieConsent(raw, now), null);
  }
});

test("analytics and marketing permissions remain independent", () => {
  assert.deepEqual(parseCookieConsent(choice({ analytics: true }), now), { version: 1, analytics: true, marketing: false, savedAt: now });
  assert.deepEqual(parseCookieConsent(choice({ marketing: true }), now), { version: 1, analytics: false, marketing: true, savedAt: now });
  assert.equal(parseCookieConsent(choice(), now)?.analytics, false);
  assert.equal(parseCookieConsent(choice(), now)?.marketing, false);
});

test("consent expires after 180 days and future timestamps are rejected", () => {
  assert.ok(parseCookieConsent(choice(), now + CONSENT_MAX_AGE - 1));
  assert.equal(parseCookieConsent(choice(), now + CONSENT_MAX_AGE), null);
  assert.equal(parseCookieConsent(choice({ savedAt: now + 1 }), now), null);
});

test("withdrawal targets tracking cookies while preserving authentication and payment cookies", () => {
  for (const name of ["_ga", "_ga_ABC", "_gid", "_gat", "_gat_gtag_ABC", "_gcl_au", "_fbp", "_fbc"]) assert.equal(isOptionalCookie(name), true, name);
  for (const name of ["session", "active_merchant_id", "csrf", "checkout_session", "theme", "_gateway"]) assert.equal(isOptionalCookie(name), false, name);
});
