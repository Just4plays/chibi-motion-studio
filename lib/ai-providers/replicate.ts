import type { AiProvider, ProviderStatus } from "./types";
import { ProviderNotConfiguredError } from "./types";

/** Paid provider (disabled without REPLICATE_API_TOKEN in server env). */
export const replicateProvider: AiProvider = {
  status(): ProviderStatus {
    const configured = Boolean(process.env.REPLICATE_API_TOKEN);
    return {
      id: "replicate", name: "Replicate (berbayar)", configured, paid: true,
      note: configured ? "API key terpasang di server." : "Nonaktif: REPLICATE_API_TOKEN kosong. Isi di .env.local server, jangan pernah di browser.",
    };
  },
  async submit(imageDataUrl, settings) {
    const token = process.env.REPLICATE_API_TOKEN;
    const model = process.env.REPLICATE_MODEL;
    if (!token || !model) throw new ProviderNotConfiguredError("Replicate");
    const res = await fetch(`https://api.replicate.com/v1/models/${model}/predictions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ input: { image: imageDataUrl, prompt: settings.prompt, duration: settings.durationSec, aspect_ratio: settings.aspectRatio } }),
    });
    if (!res.ok) throw new Error(`Replicate menolak job (HTTP ${res.status}).`);
    const data = (await res.json()) as { id?: string };
    if (!data.id) throw new Error("Replicate tidak mengembalikan job id.");
    return { jobId: data.id };
  },
};
