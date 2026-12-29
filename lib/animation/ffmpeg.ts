import { spawn } from "node:child_process";
import { getPreset, outputSize, type AnimationSettings } from "./presets";

/**
 * FREE LOCAL animation engine (ffmpeg).
 * Honest scope: cinematic camera motion + pseudo-parallax (blurred background
 * layer vs sharp foreground panel moving at a different rate) + breathing
 * idle sway + pop-up text. It does NOT animate character bodies — that needs
 * a paid AI image-to-video provider (see lib/ai-providers, disabled w/o key).
 */
export function buildFilterGraph(s: AnimationSettings, popupTextFile: string | null, fontFile: string): string {
  const { width: W, height: H } = outputSize(s.aspectRatio, s.resolution);
  const fps = 30;
  const frames = s.durationSec * fps;
  const amt = s.motionIntensity === "low" ? 0.05 : s.motionIntensity === "high" ? 0.18 : 0.1;
  const sway = s.motionIntensity === "low" ? 5 : s.motionIntensity === "high" ? 14 : 9;
  const bgW = Math.round((W * 1.2) / 2) * 2;
  const bgH = Math.round((H * 1.2) / 2) * 2;
  const fgW = Math.round((W * 0.94) / 2) * 2;
  const fgH = Math.round((H * 0.94) / 2) * 2;

  let z: string, zx: string, zy = "ih/2-(ih/zoom/2)";
  switch (s.cameraMotion) {
    case "zoom-out":
      z = `${1 + amt}-${amt}*on/${frames}`; zx = "iw/2-(iw/zoom/2)"; break;
    case "pan":
      z = `${1 + amt}`; zx = `(iw-iw/zoom)*on/${frames}`; break;
    case "static":
      z = "1.02"; zx = "iw/2-(iw/zoom/2)"; break;
    case "cinematic":
      z = `1.02+${amt / 2}*on/${frames}`; zx = `iw/2-(iw/zoom/2)+${sway * 2}*sin(2*PI*on/${frames})`; break;
    default: // zoom-in
      z = `1+${amt}*on/${frames}`; zx = "iw/2-(iw/zoom/2)";
  }

  const grade = getPreset(s.presetId).grade;
  const parts = [
    "[0:v]split=2[bg][fg]",
    `[bg]scale=${bgW}:${bgH}:force_original_aspect_ratio=increase,crop=${bgW}:${bgH},gblur=sigma=20,eq=brightness=-0.08:saturation=0.9,zoompan=z='${z}':x='${zx}':y='${zy}':d=${frames}:s=${W}x${H}:fps=${fps}[bga]`,
    `[fg]scale=${fgW}:${fgH}:force_original_aspect_ratio=decrease[fgs]`,
    `[bga][fgs]overlay=x='(W-w)/2+${sway}*sin(2*PI*t/${s.durationSec})':y='(H-h)/2+${Math.round(sway * 0.7)}*sin(2*PI*t/2.5)':eval=frame[comp]`,
  ];
  let last = "comp";
  if (grade) { parts.push(`[${last}]${grade}[graded]`); last = "graded"; }
  if (popupTextFile) {
    const fontsize = Math.max(28, Math.round(W * 0.075));
    parts.push(
      `[${last}]drawtext=fontfile=${fontFile}:textfile=${popupTextFile}:fontsize=${fontsize}:fontcolor=white:borderw=3:bordercolor=black:box=1:boxcolor=black@0.45:boxborderw=14:x=(w-text_w)/2:y=${Math.round(H * 0.07)}:alpha='if(lt(t\\,0.3)\\,t/0.3\\,1)'[titled]`,
    );
    last = "titled";
  }
  parts.push(`[${last}]format=yuv420p[v]`);
  return parts.join(";");
}

export function renderLocalVideo(opts: {
  inputPath: string;
  outputPath: string;
  settings: AnimationSettings;
  popupTextFile: string | null;
}): Promise<void> {
  const ffmpeg = process.env.FFMPEG_PATH || "ffmpeg";
  const fontFile = process.env.POPUP_FONT || "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf";
  const filter = buildFilterGraph(opts.settings, opts.popupTextFile, fontFile);
  const args = [
    "-v", "error", "-y", "-loop", "1", "-i", opts.inputPath,
    "-filter_complex", filter, "-map", "[v]",
    "-t", String(opts.settings.durationSec), "-r", "30",
    "-c:v", "libx264", "-profile:v", "high", "-level", "4.0",
    "-pix_fmt", "yuv420p", "-movflags", "+faststart", opts.outputPath,
  ];
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpeg, args, { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    const timer = setTimeout(() => { child.kill("SIGKILL"); reject(new Error("Render lokal timeout (120 detik).")); }, 120_000);
    child.stderr.on("data", (d) => { stderr = (stderr + d.toString()).slice(-2000); });
    child.on("error", (err) => { clearTimeout(timer); reject(new Error(`ffmpeg tidak bisa dijalankan (${err.message}). Mode lokal butuh ffmpeg di server.`)); });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`Render lokal gagal (ffmpeg exit ${code}). ${stderr.trim().slice(-400)}`));
    });
  });
}
