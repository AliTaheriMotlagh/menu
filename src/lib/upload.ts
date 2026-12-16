import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";

const MAX_BYTES = 12 * 1024 * 1024;
const ALLOWED = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/svg+xml",
]);

const uploadDir = path.join(process.cwd(), "public", "uploads");

export async function saveUpload(
  file: unknown,
  kind: "product" | "logo" = "product"
): Promise<string | null> {
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_BYTES) {
    throw new Error("حجم تصویر باید کمتر از ۱۲ مگابایت باشد.");
  }
  if (!ALLOWED.has(file.type)) {
    throw new Error("فرمت تصویر باید JPG، PNG، WebP یا AVIF باشد.");
  }

  const input = Buffer.from(await file.arrayBuffer());
  const source = sharp(input, { limitInputPixels: 40_000_000 }).rotate();

  const output =
    kind === "logo"
      ? await source
          .resize({
            width: 512,
            height: 512,
            fit: "contain",
            background: { r: 0, g: 0, b: 0, alpha: 0 },
            withoutEnlargement: true,
          })
          .webp({ quality: 92 })
          .toBuffer()
      : await source
          .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
          .webp({ quality: 84, effort: 4 })
          .toBuffer();

  await fs.mkdir(uploadDir, { recursive: true });
  const name = `${kind}-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 6)}.webp`;
  await fs.writeFile(path.join(uploadDir, name), output);
  return `/uploads/${name}`;
}

export async function removeUpload(url: string | null | undefined) {
  if (!url || !url.startsWith("/uploads/")) return;
  const name = path.basename(url);
  if (!/^[a-zA-Z0-9._-]+$/.test(name)) return;
  try {
    await fs.unlink(path.join(uploadDir, name));
  } catch {
    // Already gone; nothing to do.
  }
}
