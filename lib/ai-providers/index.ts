import { falProvider } from "./fal";
import { replicateProvider } from "./replicate";
import type { ProviderStatus } from "./types";

export function providerStatuses(): ProviderStatus[] {
  return [
    {
      id: "local-free", name: "Lokal gratis (ffmpeg)", configured: true, paid: false,
      note: "Gerak kamera + parallax semu + pop-up teks. Bukan tubuh chibi bergerak hidup.",
    },
    replicateProvider.status(),
    falProvider.status(),
  ];
}
export { falProvider, replicateProvider };
