import { promises as fs } from "node:fs";
import path from "node:path";
import { OUTPUT_DIR } from "@/lib/storage/history";

export const runtime = "nodejs";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("ID tidak valid", { status: 400 });
  try {
    const data = await fs.readFile(path.join(OUTPUT_DIR, `${id}.mp4`));
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": "video/mp4",
        "Content-Disposition": `attachment; filename="chibi-motion-${id.slice(0, 8)}.mp4"`,
        "Content-Length": String(data.length),
      },
    });
  } catch {
    return new Response("Video tidak ditemukan", { status: 404 });
  }
}
