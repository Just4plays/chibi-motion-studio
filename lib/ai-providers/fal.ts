import type { AiProvider, ProviderStatus } from "./types";
import { ProviderNotConfiguredError } from "./types";

/** Paid provider (disabled without FAL_KEY in server env). */
export const falProvider: AiProvider = {
  status(): ProviderStatus {
    const configured = Boolean(process.env.FAL_KEY);
    return {
      id: "fal", name: "fal.ai (berbayar)", configured, paid: true,
      note: configured ? "API key terpasang di server." : "Nonaktif: FAL_KEY kosong. Isi di .env.local server, jangan pernah di browser.",
    };
  },
  async submit(imageDataUrl, settings) {
    const key = process.env.FAL_KEY;
    const model = process.env.FAL_MODEL;
    if (!key || !model) throw new ProviderNotConfiguredError("fal.ai");
    const res = await fetch(`https://queue.fal.run/${model}`, {
      method: "POST",
      headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ image_url: imageDataUrl, prompt: settings.prompt, duration: String(settings.durationSec), aspect_ratio: settings.aspectRatio }),
    });
    if (!res.ok) throw new Error(`fal.ai menolak job (HTTP ${res.status}).`);
    const data = (await res.json()) as { request_id?: string };
    if (!data.request_id) throw new Error("fal.ai tidak mengembalikan request id.");
    return { jobId: data.request_id };
  },
};
