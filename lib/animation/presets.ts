export type AspectRatio = "9:16" | "16:9" | "1:1";
export type CameraMotion = "static" | "zoom-in" | "zoom-out" | "pan" | "cinematic";
export type MotionIntensity = "low" | "medium" | "high";

export interface AnimationSettings {
  aspectRatio: AspectRatio;
  durationSec: 5 | 10;
  resolution: 480 | 720;
  motionIntensity: MotionIntensity;
  cameraMotion: CameraMotion;
  presetId: string;
  popupText: string;
  prompt: string;
}

export interface Preset {
  id: string;
  name: string;
  description: string;
  /** Local (free) approximation: camera + parallax behaviour. NOT body animation. */
  cameraMotion: CameraMotion;
  motionIntensity: MotionIntensity;
  grade: string; // ffmpeg eq/colorbalance fragment, may be empty
  promptHint: string;
}

export const PRESETS: Preset[] = [
  { id: "natural", name: "Natural Character Movement", description: "Gentle breathing idle + slow push-in", cameraMotion: "zoom-in", motionIntensity: "low", grade: "", promptHint: "All characters move naturally with subtle breathing, blinking and small head turns." },
  { id: "walking", name: "Walking Animation", description: "Tracking pan that follows the scene", cameraMotion: "pan", motionIntensity: "medium", grade: "", promptHint: "Characters walk forward together at a steady pace, arms swinging naturally." },
  { id: "talking", name: "Talking Animation", description: "Slow push-in, focus on faces", cameraMotion: "zoom-in", motionIntensity: "low", grade: "", promptHint: "Characters talk to each other with natural mouth movement, nods and expressions." },
  { id: "romantic", name: "Romantic Interaction", description: "Warm grade, slow cinematic drift", cameraMotion: "cinematic", motionIntensity: "low", grade: "eq=saturation=1.15:gamma_r=1.05:gamma_b=0.95", promptHint: "The characters look at each other warmly, hands stay connected, gentle smiles." },
  { id: "fighting", name: "Fighting Animation", description: "Fast push, higher contrast, shake-free impact feel", cameraMotion: "zoom-in", motionIntensity: "high", grade: "eq=contrast=1.12:saturation=1.1", promptHint: "Characters clash in a dynamic fight, fast but readable movements, no morphing." },
  { id: "cinematic", name: "Cinematic Camera Movement", description: "Slow zoom-out reveal with vignette", cameraMotion: "zoom-out", motionIntensity: "medium", grade: "vignette=PI/5", promptHint: "Cinematic camera reveal, characters stay in character, environment moves subtly." },
  { id: "historical", name: "Historical Storytelling", description: "Warm archival grade, dignified slow pan", cameraMotion: "pan", motionIntensity: "low", grade: "eq=saturation=0.92:gamma_r=1.06:gamma_g=1.0:gamma_b=0.9", promptHint: "Historical storytelling mood; costumes and setting stay period-accurate." },
  { id: "fantasy", name: "Fantasy Animation", description: "Vivid grade, magical cinematic drift", cameraMotion: "cinematic", motionIntensity: "medium", grade: "eq=saturation=1.25:contrast=1.05", promptHint: "Fantasy atmosphere, hair and clothing move with a magical breeze, sparkles in the air." },
];

export function getPreset(id: string): Preset {
  return PRESETS.find((p) => p.id === id) ?? PRESETS[0];
}

export function outputSize(aspect: AspectRatio, resolution: 480 | 720): { width: number; height: number } {
  // resolution = short side: 720p vertical is 720x1280, horizontal 1280x720.
  const even = (n: number) => Math.round(n / 2) * 2;
  if (aspect === "9:16") return { width: resolution, height: even((resolution * 16) / 9) };
  if (aspect === "16:9") return { width: even((resolution * 16) / 9), height: resolution };
  return { width: resolution, height: resolution };
}
