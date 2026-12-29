"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PRESETS, getPreset, type AnimationSettings } from "@/lib/animation/presets";
import { buildPrompt } from "@/lib/animation/prompt";

interface Job {
  id: string; createdAt: string; status: string; mode: string;
  settings: AnimationSettings; videoUrl: string | null; error: string | null;
}
interface Provider { id: string; name: string; configured: boolean; paid: boolean; note: string }

const MAX_MB = 10;

export default function Studio() {
  const [tab, setTab] = useState<"studio" | "history" | "settings">("studio");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const [presetId, setPresetId] = useState("historical");
  const [aspectRatio, setAspectRatio] = useState<AnimationSettings["aspectRatio"]>("9:16");
  const [durationSec, setDurationSec] = useState<5 | 10>(5);
  const [resolution, setResolution] = useState<480 | 720>(720);
  const [motionIntensity, setMotionIntensity] = useState<AnimationSettings["motionIntensity"]>("medium");
  const [cameraMotion, setCameraMotion] = useState<AnimationSettings["cameraMotion"]>("cinematic");
  const [popupText, setPopupText] = useState("");
  const [prompt, setPrompt] = useState(() => buildPrompt({ presetId: "historical", cameraMotion: "cinematic", motionIntensity: "medium" }));
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Job | null>(null);
  const [history, setHistory] = useState<Job[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    const [h, p] = await Promise.all([
      fetch("/api/history").then((r) => r.json()).catch(() => ({ jobs: [] })),
      fetch("/api/providers").then((r) => r.json()).catch(() => ({ providers: [] })),
    ]);
    setHistory(h.jobs ?? []);
    setProviders(p.providers ?? []);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    if (!busy) return;
    setElapsed(0);
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [busy]);

  function pickFile(f: File | null) {
    setError(null); setResult(null);
    if (!f) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) { setError("Format harus JPG, PNG, atau WEBP."); return; }
    if (f.size > MAX_MB * 1024 * 1024) { setError(`Ukuran gambar maksimal ${MAX_MB} MB.`); return; }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  function applyPreset(id: string) {
    const p = getPreset(id);
    setPresetId(id);
    setCameraMotion(p.cameraMotion);
    setMotionIntensity(p.motionIntensity);
    setPrompt(buildPrompt({ presetId: id, cameraMotion: p.cameraMotion, motionIntensity: p.motionIntensity }));
  }

  async function generate() {
    if (!file) { setError("Upload gambar chibi dulu."); return; }
    setBusy(true); setError(null); setResult(null);
    const settings: AnimationSettings = { aspectRatio, durationSec, resolution, motionIntensity, cameraMotion, presetId, popupText, prompt };
    const form = new FormData();
    form.append("image", file);
    form.append("settings", JSON.stringify(settings));
    try {
      const res = await fetch("/api/generate", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generate gagal.");
      setResult(data.job);
      refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generate gagal.");
    } finally {
      setBusy(false);
    }
  }

  const seg = (active: boolean) =>
    `px-3 py-2 rounded-lg text-sm border ${active ? "bg-[#e11d2e] border-[#e11d2e] text-white" : "bg-[#232329] border-white/10 text-[#c7ccd1]"}`;

  return (
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-6">
      <header className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight">Chibi Motion <span className="text-[#e11d2e]">Studio</span></h1>
        <p className="mt-1 text-sm text-[#c7ccd1]">Gambar chibi diam → video MP4 bergerak. Prioritas 9:16 buat Reels.</p>
        <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200">
          <strong>Mode lokal gratis (jujur):</strong> gerak kamera sinematik + parallax semu + napas/idle halus + pop-up teks.
          Ini <strong>bukan</strong> tubuh chibi bergerak hidup dan bukan AI image-to-video. Gerak tubuh asli butuh provider AI berbayar
          (Replicate/fal.ai) yang saat ini <strong>nonaktif</strong> tanpa API key.
        </div>
      </header>

      <nav className="mb-5 grid grid-cols-3 gap-2">
        {(["studio", "history", "settings"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={seg(tab === t)}>
            {t === "studio" ? "Studio" : t === "history" ? `History (${history.length})` : "API Settings"}
          </button>
        ))}
      </nav>

      {tab === "studio" && (
        <section className="space-y-5">
          <div
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); pickFile(e.dataTransfer.files?.[0] ?? null); }}
            onClick={() => inputRef.current?.click()}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-5 text-center ${drag ? "border-[#e11d2e] bg-[#e11d2e]/10" : "border-white/15 bg-[#1b1b1f]"}`}
          >
            <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
              onChange={(e) => pickFile(e.target.files?.[0] ?? null)} />
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Preview gambar chibi" className="mx-auto max-h-80 rounded-xl object-contain" />
            ) : (
              <p className="py-8 text-[#c7ccd1]">Ketuk atau seret gambar chibi ke sini<br /><span className="text-xs">JPG / PNG / WEBP, maks {MAX_MB} MB</span></p>
            )}
            {file && <p className="mt-2 text-xs text-[#c7ccd1]">{file.name} — ketuk buat ganti gambar</p>}
          </div>

          <div>
            <h2 className="mb-2 font-semibold">Preset animasi</h2>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((p) => (
                <button key={p.id} onClick={() => applyPreset(p.id)}
                  className={`rounded-xl border p-3 text-left ${presetId === p.id ? "border-[#e11d2e] bg-[#e11d2e]/10" : "border-white/10 bg-[#1b1b1f]"}`}>
                  <span className="block text-sm font-semibold">{p.name}</span>
                  <span className="block text-xs text-[#c7ccd1]">{p.description}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <h3 className="mb-2 text-sm font-semibold">Aspect ratio</h3>
              <div className="flex gap-2">{(["9:16", "16:9", "1:1"] as const).map((a) => (
                <button key={a} className={seg(aspectRatio === a)} onClick={() => setAspectRatio(a)}>{a}</button>))}</div>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold">Durasi</h3>
              <div className="flex gap-2">{([5, 10] as const).map((d) => (
                <button key={d} className={seg(durationSec === d)} onClick={() => setDurationSec(d)}>{d} dtk</button>))}</div>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold">Resolusi</h3>
              <div className="flex gap-2">{([480, 720] as const).map((r) => (
                <button key={r} className={seg(resolution === r)} onClick={() => setResolution(r)}>{r}p</button>))}</div>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold">Motion intensity</h3>
              <div className="flex gap-2">{(["low", "medium", "high"] as const).map((m) => (
                <button key={m} className={seg(motionIntensity === m)} onClick={() => setMotionIntensity(m)}>{m}</button>))}</div>
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold">Camera motion</h3>
            <div className="flex flex-wrap gap-2">
              {(["static", "zoom-in", "zoom-out", "pan", "cinematic"] as const).map((c) => (
                <button key={c} className={seg(cameraMotion === c)} onClick={() => setCameraMotion(c)}>{c}</button>))}
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Teks pop-up (opsional, maks 60 karakter)</span>
            <input value={popupText} onChange={(e) => setPopupText(e.target.value.slice(0, 60))}
              placeholder="mis. 23 TUSUKAN" className="w-full rounded-xl border border-white/10 bg-[#1b1b1f] p-3" />
          </label>

          <label className="block">
            <span className="mb-1 flex items-center justify-between text-sm font-semibold">
              Prompt animasi (bisa diedit)
              <button type="button" className="text-xs text-[#e11d2e]"
                onClick={() => setPrompt(buildPrompt({ presetId, cameraMotion, motionIntensity }))}>
                Buat ulang dari preset
              </button>
            </span>
            <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={5}
              className="w-full rounded-xl border border-white/10 bg-[#1b1b1f] p-3 text-sm" />
            <span className="mt-1 block text-xs text-[#c7ccd1]">
              Prompt ini dipakai provider AI berbayar bila nanti diaktifkan, dan tersimpan di history. Mode lokal gratis tidak mengirim prompt ke mana pun.
            </span>
          </label>

          {error && <div className="rounded-xl border border-[#e11d2e]/40 bg-[#e11d2e]/10 p-3 text-sm">{error}</div>}

          <button onClick={generate} disabled={busy || !file}
            className="w-full rounded-2xl bg-[#e11d2e] py-4 text-lg font-bold disabled:opacity-40">
            {busy ? `Merender lokal… ${elapsed} dtk` : "Generate MP4 (gratis, lokal)"}
          </button>
          {busy && <p className="text-center text-xs text-[#c7ccd1]">Server sedang merender pakai ffmpeg. Jangan tutup halaman.</p>}

          {result?.videoUrl && (
            <div className="space-y-3 rounded-2xl border border-white/10 bg-[#1b1b1f] p-4">
              <h2 className="font-semibold">Hasil</h2>
              <video src={result.videoUrl} controls playsInline className="mx-auto max-h-[70vh] rounded-xl" />
              <a href={result.videoUrl} download className="block rounded-xl bg-white py-3 text-center font-bold text-black">
                Download MP4
              </a>
              <p className="text-xs text-[#c7ccd1]">
                {result.settings.aspectRatio} · {result.settings.durationSec} dtk · {result.settings.resolution}p · preset {result.settings.presetId} · mode lokal gratis
              </p>
            </div>
          )}
        </section>
      )}

      {tab === "history" && (
        <section className="space-y-3">
          {history.length === 0 && <p className="text-[#c7ccd1]">Belum ada generate. Buat yang pertama di tab Studio.</p>}
          {history.map((j) => (
            <article key={j.id} className="rounded-2xl border border-white/10 bg-[#1b1b1f] p-4">
              <p className="text-sm font-semibold">{new Date(j.createdAt).toLocaleString("id-ID")} · {j.status} · {j.mode}</p>
              <p className="text-xs text-[#c7ccd1]">
                {j.settings.aspectRatio} · {j.settings.durationSec} dtk · {j.settings.resolution}p · {j.settings.presetId} · kamera {j.settings.cameraMotion}
                {j.settings.popupText ? ` · pop-up “${j.settings.popupText}”` : ""}
              </p>
              {j.error && <p className="mt-1 text-xs text-red-300">{j.error}</p>}
              {j.videoUrl && (
                <>
                  <video src={j.videoUrl} controls playsInline preload="metadata" className="mt-3 max-h-64 rounded-xl" />
                  <a href={j.videoUrl} download className="mt-2 inline-block text-sm font-semibold text-[#e11d2e]">Download MP4</a>
                </>
              )}
            </article>
          ))}
        </section>
      )}

      {tab === "settings" && (
        <section className="space-y-3">
          <p className="text-sm text-[#c7ccd1]">
            API key hanya dibaca server dari environment variable (.env.local), tidak pernah dikirim ke browser.
            Tanpa key, provider berbayar nonaktif dan aplikasi tidak akan pura-pura berhasil generate.
          </p>
          {providers.map((p) => (
            <article key={p.id} className="rounded-2xl border border-white/10 bg-[#1b1b1f] p-4">
              <p className="font-semibold">{p.name} — {p.configured ? "aktif" : "nonaktif"}</p>
              <p className="text-sm text-[#c7ccd1]">{p.note}</p>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
