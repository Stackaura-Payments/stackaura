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

  const button =
    "min-h-11 rounded-xl border border-[#617e75] px-3 py-2 font-semibold hover:bg-[#e3eee8] disabled:opacity-50";
  return (
    <section className="mx-auto max-w-7xl space-y-5 px-4 py-6 text-[#102b24] sm:px-6">
      <div className="rounded-2xl border border-[#9ab6aa] bg-white p-5">
        <h1 className="text-2xl font-bold">Business verification</h1>
        <p className="mt-2 text-sm">
          Review submitted business details and record your decision. Live
          payments also require approved owner identity verification.
        </p>
        <label className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          Queue
          <select
            className={button}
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
        </label>
      </div>
      {message && (
        <p role="status" className="rounded-xl bg-[#e3eee8] p-3">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-[#fff0ed] p-3 text-[#882d21]">
          {error}
        </p>
      )}
      {!queue && !error && <p role="status">Loading queue…</p>}
      {queue && !queue.profiles.length && <p>No businesses in this queue.</p>}
      <div className="grid gap-3">
        {queue?.profiles.map((profile) => (
          <article
            key={profile.merchantId}
            className="rounded-2xl border border-[#9ab6aa] bg-white p-5"
          >
            <h2 className="break-words text-lg font-bold">
              {profile.legalName}
            </h2>
            <p className="mt-1 text-sm">
              {profile.registrationNumber} · {profile.country} ·{" "}
              {statuses[profile.status]}
            </p>
            <dl className="my-3 grid gap-2 text-sm sm:grid-cols-3">
              <div>
                <dt className="font-semibold">Representative</dt>
                <dd className="break-words">{profile.representativeName}</dd>
              </div>
              <div>
                <dt className="font-semibold">Business activity</dt>
                <dd className="break-words">{profile.businessActivity}</dd>
              </div>
              <div>
                <dt className="font-semibold">Business address</dt>
                <dd className="break-words">{profile.businessAddress}</dd>
              </div>
            </dl>
            {profile.status !== "ACTION_REQUIRED" && (
              <button
                className={button}
                type="button"
                disabled={saving}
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
                Review {profile.legalName}
              </button>
            )}
            {selection?.merchantId === profile.merchantId && (
              <form
                onSubmit={save}
                className="mt-4 space-y-3 border-t border-[#9ab6aa] pt-4"
              >
                <label className="grid gap-1 font-semibold">
                  Decision
                  <select
                    className={button}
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
                    className="rounded-xl border border-[#617e75] p-3 font-normal"
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    required
                    maxLength={500}
                    disabled={saving}
                  />
                </label>
                <button
                  className={button}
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
    </section>
  );
}
