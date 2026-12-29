export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export type ImageKind = "jpeg" | "png" | "webp";

/** Sniff magic bytes so a renamed file cannot sneak through. */
export function sniffImageKind(buf: Buffer): ImageKind | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "webp";
  return null;
}

export function validateImage(buf: Buffer, declaredType: string): { ok: true; kind: ImageKind } | { ok: false; error: string } {
  if (buf.length === 0) return { ok: false, error: "File kosong." };
  if (buf.length > MAX_IMAGE_BYTES) return { ok: false, error: "Ukuran gambar maksimal 10 MB." };
  if (!(ACCEPTED_TYPES as readonly string[]).includes(declaredType)) {
    return { ok: false, error: "Format harus JPG, PNG, atau WEBP." };
  }
  const kind = sniffImageKind(buf);
  if (!kind) return { ok: false, error: "Isi file bukan gambar JPG/PNG/WEBP yang valid." };
  return { ok: true, kind };
}

export function sanitizeSettings(raw: unknown): { ok: true; settings: import("../animation/presets").AnimationSettings } | { ok: false; error: string } {
  const r = (raw ?? {}) as Record<string, unknown>;
  const aspectRatio = ["9:16", "16:9", "1:1"].includes(r.aspectRatio as string) ? (r.aspectRatio as "9:16") : null;
  if (!aspectRatio) return { ok: false, error: "Aspect ratio tidak valid." };
  const durationSec = r.durationSec === 10 ? 10 : r.durationSec === 5 ? 5 : null;
  if (!durationSec) return { ok: false, error: "Durasi harus 5 atau 10 detik." };
  const resolution = r.resolution === 480 ? 480 : r.resolution === 720 ? 720 : null;
  if (!resolution) return { ok: false, error: "Resolusi harus 480p atau 720p." };
  const motionIntensity = ["low", "medium", "high"].includes(r.motionIntensity as string) ? (r.motionIntensity as "low") : null;
  if (!motionIntensity) return { ok: false, error: "Motion intensity tidak valid." };
  const cameraMotion = ["static", "zoom-in", "zoom-out", "pan", "cinematic"].includes(r.cameraMotion as string) ? (r.cameraMotion as "static") : null;
  if (!cameraMotion) return { ok: false, error: "Camera motion tidak valid." };
  const presetId = typeof r.presetId === "string" ? r.presetId.slice(0, 40) : "natural";
  const popupText = typeof r.popupText === "string" ? r.popupText.slice(0, 60) : "";
  const prompt = typeof r.prompt === "string" ? r.prompt.slice(0, 2000) : "";
  return { ok: true, settings: { aspectRatio, durationSec, resolution, motionIntensity, cameraMotion, presetId, popupText, prompt } };
}
