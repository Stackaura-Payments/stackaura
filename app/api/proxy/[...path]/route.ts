import { NextRequest, NextResponse } from "next/server";
import { buildServerApiUrl } from "@/app/lib/server-api";
import { isSameOriginRequest } from "@/app/lib/request-origin";

const ALLOWED_PROXY_ROUTES = [
  { method: "POST", pattern: /^v1\/auth\/workspace$/ },
  { method: "GET", pattern: /^v1\/admin\/business-verification$/ },
  { method: "POST", pattern: /^v1\/admin\/business-verification\/[^/]+\/decision$/ },
  { method: "GET", pattern: /^v1\/merchants\/[^/]+\/business-verification$/ },
  { method: "GET", pattern: /^v1\/merchants\/[^/]+\/business-verification\/representative-(?:sandbox|live)$/ },
  { method: "POST", pattern: /^v1\/merchants\/[^/]+\/business-verification\/representative-(?:sandbox|live)$/ },
  { method: "POST", pattern: /^v1\/merchants\/[^/]+\/business-verification(?:\/submit)?$/ },
  { method: "GET", pattern: /^v1\/merchants\/[^/]+\/api-keys$/ },
  { method: "POST", pattern: /^v1\/merchants\/[^/]+\/api-keys$/ },
  { method: "POST", pattern: /^v1\/merchants\/[^/]+\/api-keys\/[^/]+\/revoke$/ },
  { method: "GET", pattern: /^v1\/merchants\/[^/]+\/gateways\/(?:ozow|yoco|paystack)$/ },
  { method: "POST", pattern: /^v1\/merchants\/[^/]+\/gateways\/(?:ozow|yoco|paystack)$/ },
  { method: "POST", pattern: /^v1\/merchants\/[^/]+\/gateways\/paystack\/test-connection$/ },
  { method: "GET", pattern: /^v1\/support\/conversations$/ },
  { method: "GET", pattern: /^v1\/support\/conversations\/[^/]+$/ },
  { method: "POST", pattern: /^v1\/support\/chat$/ },
  { method: "POST", pattern: /^v1\/support\/conversations\/[^/]+\/escalate$/ },
] as const;

type RouteContext = {
  params: Promise<{ path?: string[] }>;
};

async function getPath(ctx: RouteContext) {
  const params = await ctx.params;
  return (params?.path ?? []).join("/");
}

function forwardHeaders(req: NextRequest) {
  const h = new Headers();
  h.set("accept", "application/json");

  const ct = req.headers.get("content-type");
  if (ct) h.set("content-type", ct);

  const cookie = req.headers.get("cookie");
  if (cookie) h.set("cookie", cookie);
  return h;
}

function normalizeProxyPath(path: string) {
  return path.replace(/^\/+|\/+$/g, "");
}

function isAllowedProxyRoute(method: string, path: string) {
  return ALLOWED_PROXY_ROUTES.some(
    (route) => route.method === method && route.pattern.test(path)
  );
}

async function proxy(req: NextRequest, ctx: RouteContext, method: string) {
  const path = normalizeProxyPath(await getPath(ctx));
  if (!isAllowedProxyRoute(method, path)) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  if (method === "POST" && (path === "v1/auth/workspace" || path.includes("/business-verification"))) {
    if (!isSameOriginRequest(req) || !/^application\/json(?:;|$)/i.test(req.headers.get("content-type") ?? "")) {
      return NextResponse.json({ message: "Invalid request origin or content type" }, { status: 403 });
    }
  }

  const url = new URL(req.url);
  const target = `${buildServerApiUrl(path)}${url.search}`;
  let res: Response;
  try {
    res = await fetch(target, {
      method,
      headers: forwardHeaders(req),
      body: method === "GET" || method === "HEAD" ? undefined : await req.arrayBuffer(),
      signal: AbortSignal.timeout(path === "v1/support/chat" ? 30000 : 8000),
    });
  } catch {
    return NextResponse.json(
      { message: "Service unavailable. Please try again shortly." },
      { status: 503 }
    );
  }

  const body = await res.arrayBuffer();
  const outHeaders = new Headers();
  outHeaders.set("content-type", res.headers.get("content-type") ?? "application/json");
  if (path.includes("/business-verification") || path === "v1/auth/workspace") outHeaders.set("Cache-Control", "no-store");

  return new NextResponse(body, { status: res.status, headers: outHeaders });
}

export async function GET(req: NextRequest, ctx: RouteContext) {
  return proxy(req, ctx, "GET");
}
export async function POST(req: NextRequest, ctx: RouteContext) {
  return proxy(req, ctx, "POST");
}
