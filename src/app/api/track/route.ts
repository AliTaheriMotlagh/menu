import { trackEvent } from "@/lib/data";

export const runtime = "nodejs";

const hits = new Map<string, { count: number; reset: number }>();

function allowed(key: string) {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.reset < now) {
    hits.set(key, { count: 1, reset: now + 60_000 });
    return true;
  }
  if (entry.count >= 90) return false;
  entry.count += 1;
  return true;
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";

  if (!allowed(ip)) {
    return new Response(null, { status: 429 });
  }

  let body: { kind?: string; productId?: number } = {};
  try {
    const raw = await request.text();
    if (raw.length > 400) return new Response(null, { status: 204 });
    body = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 204 });
  }

  if (body.kind !== "view" && body.kind !== "product") {
    return new Response(null, { status: 400 });
  }

  const productId =
    Number.isInteger(body.productId) && Number(body.productId) > 0
      ? Number(body.productId)
      : null;

  trackEvent(body.kind, productId);
  return new Response(null, { status: 204 });
}
