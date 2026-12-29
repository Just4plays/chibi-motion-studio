import type { AnimationSettings } from "../animation/presets";

export interface ProviderStatus {
  id: "local-free" | "replicate" | "fal";
  name: string;
  configured: boolean;
  paid: boolean;
  note: string;
}

export class ProviderNotConfiguredError extends Error {
  constructor(provider: string) {
    super(`Provider ${provider} belum dikonfigurasi (API key kosong di server). Tidak ada video yang dibuat.`);
    this.name = "ProviderNotConfiguredError";
  }
}

export interface AiProvider {
  status(): ProviderStatus;
  /** Submit an image-to-video job. Must throw ProviderNotConfiguredError
   *  when no key is set — never simulate success. */
  submit(imageDataUrl: string, settings: AnimationSettings): Promise<{ jobId: string }>;
}
