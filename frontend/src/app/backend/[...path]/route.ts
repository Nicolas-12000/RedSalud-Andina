import type { NextRequest } from "next/server";

const API_BASE_URL = process.env.API_BASE_URL ?? "https://luzeeqq3bi.execute-api.us-east-1.amazonaws.com";
const MAX_REQUEST_BYTES = 10 * 1024 * 1024;
const FORWARDED_REQUEST_HEADERS = ["authorization", "content-type", "x-access-reason"];
const FORWARDED_RESPONSE_HEADERS = [
  "content-type",
  "content-disposition",
  "x-data-freshness",
  "x-data-expires-at",
  "x-data-source",
];

async function forward(request: NextRequest, context: RouteContext<"/backend/[...path]">) {
  const baseUrl = new URL(API_BASE_URL);
  if (baseUrl.protocol !== "https:") return Response.json({ message: "Configuración de servicio inválida." }, { status: 500 });
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_REQUEST_BYTES) return Response.json({ message: "El archivo supera el límite permitido." }, { status: 413 });
  const { path } = await context.params;
  const upstreamUrl = new URL(`/${path.map(encodeURIComponent).join("/")}`, baseUrl);
  upstreamUrl.search = request.nextUrl.search;

  const requestHeaders = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) requestHeaders.set(name, value);
  }

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, {
      method: request.method,
      headers: requestHeaders,
      body: hasBody ? await request.arrayBuffer() : undefined,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    return Response.json({ message: "El servicio clínico no respondió." }, { status: 502 });
  }

  const responseHeaders = new Headers();
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export const GET = forward;
export const POST = forward;
export const PUT = forward;
export const PATCH = forward;
export const DELETE = forward;
