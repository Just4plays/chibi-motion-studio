import { describe, expect, it } from "vitest";
import { PRESETS, outputSize } from "../lib/animation/presets";
import { buildPrompt } from "../lib/animation/prompt";
import { buildFilterGraph } from "../lib/animation/ffmpeg";
import { sanitizeSettings, sniffImageKind, validateImage } from "../lib/validation/image";
import { providerStatuses } from "../lib/ai-providers";

const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(100)]);
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(100)]);

describe("presets", () => {
  it("has exactly the 8 required presets", () => {
    expect(PRESETS.map((p) => p.id)).toEqual([
      "natural", "walking", "talking", "romantic", "fighting", "cinematic", "historical", "fantasy",
    ]);
  });
  it("output sizes are even and 9:16 first-class", () => {
    expect(outputSize("9:16", 720)).toEqual({ width: 720, height: 1280 });
    expect(outputSize("16:9", 720)).toEqual({ width: 1280, height: 720 });
    expect(outputSize("1:1", 480)).toEqual({ width: 480, height: 480 });
  });
});

describe("prompt builder", () => {
  it("always carries character-preservation rules", () => {
    const p = buildPrompt({ presetId: "romantic", cameraMotion: "cinematic", motionIntensity: "low" });
    expect(p).toContain("Preserve original character identity");
    expect(p).toContain("No character morphing, no extra limbs");
    expect(p).toContain("hands stay connected");
  });
});

describe("image validation", () => {
  it("sniffs magic bytes", () => {
    expect(sniffImageKind(jpeg)).toBe("jpeg");
    expect(sniffImageKind(png)).toBe("png");
    expect(sniffImageKind(Buffer.from("not an image"))).toBeNull();
  });
  it("rejects fake and oversized files", () => {
    expect(validateImage(Buffer.from("hello"), "image/png").ok).toBe(false);
    expect(validateImage(Buffer.alloc(11 * 1024 * 1024), "image/png").ok).toBe(false);
    expect(validateImage(jpeg, "image/jpeg").ok).toBe(true);
  });
  it("sanitizes settings strictly", () => {
    expect(sanitizeSettings({ aspectRatio: "4:3", durationSec: 5, resolution: 720, motionIntensity: "low", cameraMotion: "pan" }).ok).toBe(false);
    const good = sanitizeSettings({ aspectRatio: "9:16", durationSec: 10, resolution: 480, motionIntensity: "high", cameraMotion: "zoom-in", presetId: "fighting", popupText: "x".repeat(100), prompt: "p" });
    expect(good.ok).toBe(true);
    if (good.ok) expect(good.settings.popupText.length).toBe(60);
  });
});

describe("ffmpeg filter graph", () => {
  it("builds parallax layers and popup text", () => {
    const f = buildFilterGraph(
      { aspectRatio: "9:16", durationSec: 5, resolution: 720, motionIntensity: "medium", cameraMotion: "zoom-in", presetId: "historical", popupText: "HALO", prompt: "" },
      "/tmp/popup.txt", "/tmp/font.ttf",
    );
    expect(f).toContain("gblur");
    expect(f).toContain("overlay=");
    expect(f).toContain("drawtext=");
    expect(f).toContain("format=yuv420p");
  });
});

describe("providers honesty", () => {
  it("paid providers are disabled without keys, local is free", () => {
    const s = providerStatuses();
    expect(s.find((p) => p.id === "local-free")?.paid).toBe(false);
    // In CI/test env no keys are set.
    if (!process.env.REPLICATE_API_TOKEN) expect(s.find((p) => p.id === "replicate")?.configured).toBe(false);
    if (!process.env.FAL_KEY) expect(s.find((p) => p.id === "fal")?.configured).toBe(false);
  });
});
