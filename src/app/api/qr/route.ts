import QRCode from "qrcode";
import { getSettings } from "@/lib/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function color(value: string | null, fallback: string) {
  return value && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

function safeName(value: string) {
  return value.replace(/[^\p{L}\p{N}_-]/gu, "").slice(0, 24);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const settings = getSettings();
  const base = (settings.public_url?.trim() || url.origin).replace(/\/+$/, "");
  const table = (url.searchParams.get("t") || "").slice(0, 24).trim();
  const target = table ? `${base}/?t=${encodeURIComponent(table)}` : `${base}/`;

  const format = url.searchParams.get("format") === "svg" ? "svg" : "png";
  const requested = Number(url.searchParams.get("size"));
  const size = Number.isFinite(requested)
    ? Math.min(1600, Math.max(240, Math.round(requested)))
    : 720;
  const dark = color(url.searchParams.get("dark"), "#0d0a07");
  const light = color(url.searchParams.get("light"), "#f6ead6");
  const download = url.searchParams.get("download") === "1";
  const filename = `menu-qr${table ? `-${safeName(table)}` : ""}.${format}`;

  const options = {
    width: size,
    margin: 2,
    errorCorrectionLevel: "M" as const,
    color: { dark, light },
  };

  try {
    if (format === "svg") {
      const svg = await QRCode.toString(target, { ...options, type: "svg" });
      return new Response(svg, {
        headers: {
          "content-type": "image/svg+xml; charset=utf-8",
          "cache-control": "public, max-age=300",
          ...(download
            ? { "content-disposition": `attachment; filename="${filename}"` }
            : {}),
        },
      });
    }

    const png = await QRCode.toBuffer(target, { ...options, type: "png" });
    return new Response(new Uint8Array(png), {
      headers: {
        "content-type": "image/png",
        "cache-control": "public, max-age=300",
        ...(download
          ? { "content-disposition": `attachment; filename="${filename}"` }
          : {}),
      },
    });
  } catch {
    return new Response("QR generation failed", { status: 500 });
  }
}
