import { getPreset, type AnimationSettings } from "./presets";

export const PRESERVATION_RULES = [
  "Preserve original character identity and facial structure.",
  "Preserve hairstyles, costumes and accessories exactly.",
  "Maintain consistent chibi proportions and the original art style.",
  "Keep all characters in their original scene; animate multiple characters simultaneously.",
  "No character morphing, no extra limbs or fingers, no scene replacement.",
].join(" ");

/** Build an editable prompt. Used as-is for paid AI providers; in free local
 *  mode it is stored with the job for honesty/reuse, not sent anywhere. */
export function buildPrompt(settings: Pick<AnimationSettings, "presetId" | "cameraMotion" | "motionIntensity">, userNote = ""): string {
  const preset = getPreset(settings.presetId);
  const camera =
    settings.cameraMotion === "static" ? "Static camera."
    : settings.cameraMotion === "zoom-in" ? "Slow cinematic push-in."
    : settings.cameraMotion === "zoom-out" ? "Slow cinematic zoom-out reveal."
    : settings.cameraMotion === "pan" ? "Smooth tracking pan across the scene."
    : "Cinematic camera drift with gentle parallax.";
  const intensity =
    settings.motionIntensity === "low" ? "Subtle, gentle movement."
    : settings.motionIntensity === "high" ? "Energetic, pronounced movement."
    : "Natural medium movement.";
  return [
    "Animate all visible characters naturally while preserving their original facial identity, clothing, body proportions, and artistic style.",
    preset.promptHint,
    "Hair and clothing move gently with the wind. Add subtle environmental movement.",
    camera,
    intensity,
    "Maintain visual consistency throughout the entire video.",
    PRESERVATION_RULES,
    userNote.trim(),
  ].filter(Boolean).join(" ");
}
