import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { renderLocalVideo } from "@/lib/animation/ffmpeg";
import { addHistory, ensureDirs, OUTPUT_DIR, UPLOAD_DIR, type JobRecord } from "@/lib/storage/history";
import { sanitizeSettings, validateImage } from "@/lib/validation/image";

export const runtime = "nodejs";
export const maxDuration = 180;

const EXT = { jpeg: "jpg", png: "png", webp: "webp" } as const;

export async function POST(req: Request) {
  let record: JobRecord | null = null;
  try {
    const form = await req.formData();
    const file = form.get("image");
    if (!(file instanceof File)) return NextResponse.json({ error: "Gambar wajib diupload." }, { status: 400 });
    const rawSettings = form.get("settings");
    let parsed: unknown = {};
    try { parsed = JSON.parse(typeof rawSettings === "string" ? rawSettings : "{}"); }
    catch { return NextResponse.json({ error: "Settings bukan JSON valid." }, { status: 400 }); }
    const checked = sanitizeSettings(parsed);
    if (!checked.ok) return NextResponse.json({ error: checked.error }, { status: 400 });
    const settings = checked.settings;

    const buf = Buffer.from(await file.arrayBuffer());
    const valid = validateImage(buf, file.type);
    if (!valid.ok) return NextResponse.json({ error: valid.error }, { status: 400 });

    await ensureDirs();
    const id = randomUUID();
    const inputPath = path.join(UPLOAD_DIR, `${id}.${EXT[valid.kind]}`);
    const outputPath = path.join(OUTPUT_DIR, `${id}.mp4`);
    await fs.writeFile(inputPath, buf);

    let popupTextFile: string | null = null;
    if (settings.popupText.trim()) {
      popupTextFile = path.join(UPLOAD_DIR, `${id}.txt`);
      // Strip characters drawtext would treat specially; textfile avoids most escaping.
      await fs.writeFile(popupTextFile, settings.popupText.replace(/[%\\]/g, "").slice(0, 60));
    }

    record = {
      id, createdAt: new Date().toISOString(), status: "done", mode: "local-free",
      settings, videoUrl: `/api/video/${id}`, error: null,
    };
    await renderLocalVideo({ inputPath, outputPath, settings, popupTextFile });
    await addHistory(record);
    return NextResponse.json({ job: record });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Generate gagal.";
    if (record) {
      record.status = "failed"; record.videoUrl = null; record.error = message;
      await addHistory(record).catch(() => {});
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
