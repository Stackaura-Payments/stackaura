export type RequestedPlanCode = "starter" | "growth";

export function parseRequestedPlanCode(value: unknown): RequestedPlanCode | null {
  return value === "starter" || value === "growth" ? value : null;
}
