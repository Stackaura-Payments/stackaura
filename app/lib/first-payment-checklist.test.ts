import assert from "node:assert/strict";
import { test } from "node:test";
import { getFirstPaymentChecklist, providerSetupEvidence, testKeySetupEvidence } from "./first-payment-checklist.ts";

const gateway = (connected: boolean, connectionKnown = true) => ({ connected, connectionKnown });

test("provider setup distinguishes partial outages from disconnected gateways", () => {
  assert.equal(providerSetupEvidence(null), "unknown");
  assert.equal(providerSetupEvidence([]), "unknown");
  assert.equal(providerSetupEvidence([gateway(false), gateway(false)]), "not-started");
  assert.equal(providerSetupEvidence([gateway(false), gateway(false, false)]), "unknown");
  assert.equal(providerSetupEvidence([gateway(true), gateway(false, false)]), "confirmed");
});

test("only explicitly test-scoped, non-revoked keys confirm test readiness", () => {
  assert.equal(testKeySetupEvidence(null), "unknown");
  assert.equal(testKeySetupEvidence({ error: "forbidden" }), "unknown");
  assert.equal(testKeySetupEvidence([]), "not-started");
  assert.equal(testKeySetupEvidence([{ id: "legacy", prefix: "ck", revokedAt: null }]), "unknown");
  assert.equal(testKeySetupEvidence([{ id: "incomplete", prefix: "ck_test" }]), "unknown");
  assert.equal(testKeySetupEvidence([
    { id: "live", prefix: "ck_live", revokedAt: null },
    { id: "revoked", prefix: "ck_test", revokedAt: "2026-12-01" },
  ]), "not-started");
  assert.equal(testKeySetupEvidence({ items: [{ id: "test", prefix: "ck_test", revokedAt: null }] }), "confirmed");
});

test("an active workspace with configured prerequisites is never called live ready or tested", () => {
  const checklist = getFirstPaymentChecklist({ provider: "confirmed", testKey: "confirmed", workspaceActive: true });
  assert.deepEqual(checklist.map(({ status }) => status), ["Configured", "Test key exists", "Not verified here", "Review before going live"]);
  assert.equal(checklist[2].href, "/docs#test-api-key");
  assert.match(checklist[2].detail, /without creating or charging a payment/);
});

test("unknown states do not display an instruction implying setup is missing", () => {
  const checklist = getFirstPaymentChecklist({ provider: "unknown", testKey: "unknown", workspaceActive: false });
  assert.deepEqual(checklist.map(({ status }) => status), ["Not verified", "Not verified", "Not verified here", "Workspace inactive"]);
});

test("absence is limited to the three providers the console can check", () => {
  const [step] = getFirstPaymentChecklist({ provider: "not-started", testKey: "not-started", workspaceActive: true });
  assert.equal(step.status, "No console provider configured");
  assert.match(step.detail, /Ozow, Yoco or Paystack/);
});
