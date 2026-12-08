"use client";

import { useEffect, useState, type FormEvent } from "react";

const endpoint = "/api/proxy/v1/admin/business-verification";
const statuses = {
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under review",
  VERIFIED: "Verified",
  ACTION_REQUIRED: "Changes required",
} as const;

type Status = keyof typeof statuses;
type Profile = {
  merchantId: string;
  legalName: string;
  registrationNumber: string;
  country: string;
  businessAddress: string;
  businessActivity: string;
  representativeName: string;
  status: Status;
  submittedAt: string | null;
  updatedAt: string;
};

async function responseBody<T>(response: Response): Promise<T> {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(
      typeof data.message === "string"
        ? data.message
        : "Business verification is unavailable.",
    );
  }
  return data as T;
}

export default function BusinessVerificationReviewPage() {
  const [status, setStatus] = useState<Status>("SUBMITTED");
  const [offset, setOffset] = useState(0);
  const [revision, setRevision] = useState(0);
  const [queue, setQueue] = useState<{
    profiles: Profile[];
    hasMore: boolean;
  } | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selection, setSelection] = useState<Profile | null>(null);
  const [decision, setDecision] = useState<"VERIFIED" | "ACTION_REQUIRED">(
    "VERIFIED",
  );
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    fetch(`${endpoint}?status=${status}&offset=${offset}`, {
      cache: "no-store",
      signal: abort.signal,
    })
      .then(responseBody<{ profiles: Profile[]; hasMore: boolean }>)
      .then((data) => {
        if (!abort.signal.aborted) setQueue(data);
      })
      .catch((failure: Error) => {
        if (!abort.signal.aborted) setError(failure.message);
      });
    return () => abort.abort();
  }, [status, offset, revision]);

  function changeQueue(nextStatus: Status, nextOffset: number) {
    setError("");
    setQueue(null);
    setSelection(null);
    setStatus(nextStatus);
    setOffset(nextOffset);
    setRevision((value) => value + 1);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selection || saving || !reason.trim()) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(
        `${endpoint}/${encodeURIComponent(selection.merchantId)}/decision`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision,
            reason,
            version: selection.updatedAt,
          }),
        },
      );
      await responseBody<{ status: Status }>(response);
      setMessage(`${selection.legalName} updated to ${statuses[decision]}.`);
      changeQueue(status, 0);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Could not save the decision.",
      );
    } finally {
      setSaving(false);
    }
  }

  const button = "console-button console-button-secondary";
  return (
    <main className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Business verification</h1>
          <p className="console-muted mt-1 text-sm">
            Live API keys and payments require approved business and owner
            identity verification.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="verification-queue" className="console-muted text-sm">
            Queue
          </label>
          <select
            id="verification-queue"
            className="console-input max-w-40"
            disabled={saving}
            value={status}
            onChange={(event) => changeQueue(event.target.value as Status, 0)}
          >
            {Object.entries(statuses).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button
            className={button}
            type="button"
            disabled={saving}
            onClick={() => changeQueue(status, offset)}
          >
            Refresh
          </button>
        </div>
      </header>
      {message && (
        <p
          role="status"
          className="console-inset p-3 text-sm text-[var(--console-positive)]"
        >
          {message}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="console-inset p-3 text-sm text-[var(--console-warning)]"
        >
          {error}
        </p>
      )}
      {!queue && !error && (
        <p role="status" className="console-muted text-sm">
          Loading queue…
        </p>
      )}
      {queue && !queue.profiles.length && (
        <p className="console-panel console-muted p-5 text-sm">
          No businesses in this queue.
        </p>
      )}
      <div className="grid gap-3">
        {queue?.profiles.map((profile) => (
          <article
            key={profile.merchantId}
            className="console-panel p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="break-words text-lg font-semibold">
                  {profile.legalName}
                </h2>
                <p className="console-muted mt-1 text-sm">
                  {profile.registrationNumber} · {profile.country}
                </p>
              </div>
              <span
                className={`console-status ${profile.status === "VERIFIED" ? "console-status-success" : profile.status === "ACTION_REQUIRED" ? "console-status-warning" : ""}`}
              >
                {statuses[profile.status]}
              </span>
            </div>
            <dl className="my-4 grid gap-3 border-y border-[var(--console-border)] py-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="console-muted mb-1">Representative</dt>
                <dd className="break-words">{profile.representativeName}</dd>
              </div>
              <div>
                <dt className="console-muted mb-1">Business activity</dt>
                <dd className="break-words">{profile.businessActivity}</dd>
              </div>
              <div>
                <dt className="console-muted mb-1">Business address</dt>
                <dd className="break-words">{profile.businessAddress}</dd>
              </div>
            </dl>
            {profile.status !== "ACTION_REQUIRED" &&
              selection?.merchantId !== profile.merchantId && (
                <button
                  className={button}
                  type="button"
                  disabled={saving}
                  aria-label={`Review ${profile.legalName}`}
                  onClick={() => {
                    setSelection(profile);
                    setReason("");
                    setDecision(
                      profile.status === "VERIFIED"
                        ? "ACTION_REQUIRED"
                        : "VERIFIED",
                    );
                  }}
                >
                  Review business
                </button>
              )}
            {selection?.merchantId === profile.merchantId && (
              <form
                onSubmit={save}
                className="console-inset max-w-2xl space-y-3 p-4 text-sm"
              >
                <label className="grid gap-1 font-semibold">
                  Decision
                  <select
                    className="console-input"
                    value={decision}
                    disabled={saving}
                    onChange={(event) =>
                      setDecision(event.target.value as typeof decision)
                    }
                  >
                    {profile.status !== "VERIFIED" && (
                      <option value="VERIFIED">
                        Approve business verification
                      </option>
                    )}
                    <option value="ACTION_REQUIRED">
                      {profile.status === "VERIFIED"
                        ? "Revoke verification and request changes"
                        : "Request changes"}
                    </option>
                  </select>
                </label>
                <label className="grid gap-1 font-semibold">
                  Internal review reason
                  <textarea
                    className="console-input font-normal"
                    rows={3}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    required
                    maxLength={500}
                    disabled={saving}
                  />
                </label>
                <button
                  className="console-button console-button-primary"
                  disabled={saving || !reason.trim()}
                  type="submit"
                >
                  {saving ? "Saving…" : "Save decision"}
                </button>
                <button
                  className={`${button} ml-2`}
                  disabled={saving}
                  type="button"
                  onClick={() => setSelection(null)}
                >
                  Cancel
                </button>
              </form>
            )}
          </article>
        ))}
      </div>
      {(offset > 0 || queue?.hasMore) && (
        <nav aria-label="Queue pages" className="flex gap-2">
          <button
            className={button}
            disabled={saving || offset === 0}
            onClick={() => changeQueue(status, offset - 25)}
          >
            Previous
          </button>
          <button
            className={button}
            disabled={saving || !queue?.hasMore}
            onClick={() => changeQueue(status, offset + 25)}
          >
            Next
          </button>
        </nav>
      )}
    </main>
  );
}
