# Chibi Motion Studio

Upload gambar chibi/anime diam, jadi video MP4 bergerak. Prioritas vertikal
9:16 buat Facebook/Instagram Reels. UI gelap charcoal + aksen merah/titanium,
mobile-first, bisa dioperasikan dari browser HP.

## Kejujuran mode (baca dulu)

**Mode lokal gratis (default, tanpa API key, biaya $0):**
gerak kamera sinematik (push-in/pull-out/pan/cinematic drift) + parallax semu
(latar blur dan panel tajam bergerak beda laju) + napas/idle halus + teks
pop-up + color grade per preset. Render asli pakai ffmpeg di server,
hasil MP4 H.264 High Profile Level 4.0 + faststart.

Mode lokal **bukan** AI image-to-video dan **tidak** menggerakkan tubuh
karakter. Tubuh chibi bergerak hidup (jalan, ngomong, berkelahi) butuh model
AI image-to-video berbayar.

**Provider AI berbayar (opsional, nonaktif tanpa key):**
arsitektur modular di `lib/ai-providers/` untuk Replicate dan fal.ai.
Tanpa `REPLICATE_API_TOKEN` / `FAL_KEY` di environment server, provider
menolak job dengan error jelas. Aplikasi tidak pernah pura-pura berhasil
generate. API key hanya dibaca di server, tidak pernah dikirim ke browser.

## Fitur

- Upload JPG/PNG/WEBP drag-and-drop + preview + ganti gambar, validasi
  ukuran maks 10 MB dan magic bytes di server.
- 8 preset: Natural, Walking, Talking, Romantic, Fighting, Cinematic,
  Historical Storytelling, Fantasy.
- Prompt builder character-preservation (identitas wajah, rambut, kostum,
  proporsi, gaya gambar, tanpa morphing/tangan ekstra), bisa diedit sebelum
  generate; tersimpan di history dan siap dipakai provider AI bila diaktifkan.
- Settings: aspect 9:16 / 16:9 / 1:1, durasi 5 / 10 detik, resolusi
  480p / 720p, motion intensity low/medium/high, camera static/zoom-in/
  zoom-out/pan/cinematic, teks pop-up.
- Generate lokal → preview player + download MP4.
- History tersimpan (`data/history.json`, maks 100 entri) lengkap dengan
  settings, prompt, status, dan link download.
- Tab API Settings menampilkan status provider tanpa membocorkan key.

## Jalan lokal

Butuh Node.js >= 20 dan ffmpeg di PATH.

```bash
npm install
npm run dev        # http://localhost:3000
```

Produksi lokal/self-host:

```bash
npm run build
npm start
```

Tes dan typecheck:

```bash
npm test
npm run typecheck
```

## Konfigurasi provider berbayar (opsional)

Salin `.env.example` menjadi `.env.local` di server, isi hanya yang dipakai:

```bash
REPLICATE_API_TOKEN=...   # token Replicate milikmu sendiri
REPLICATE_MODEL=owner/model
FAL_KEY=...               # key fal.ai milikmu sendiri
FAL_MODEL=fal-ai/model
FFMPEG_PATH=ffmpeg
POPUP_FONT=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
```

Jangan commit `.env.local`. Biaya provider ditagih per generate oleh
Replicate/fal.ai ke akun pemilik key; cek harga model yang dipilih di situs
provider sebelum mengaktifkan. Mode lokal tetap $0.

## Deployment

- **Self-host / VPS / mesin lokal (disarankan buat mode gratis):** butuh
  Node + ffmpeg + disk buat `data/`. `npm run build && npm start`.
- **Vercel:** UI dan API bisa naik, tetapi serverless Vercel tidak menyediakan
  ffmpeg dan filesystem-nya ephemeral, jadi render lokal akan gagal dengan
  pesan jelas (bukan video palsu). Di Vercel, aktifkan provider berbayar atau
  pakai hanya sebagai demo UI. History file JSON juga tidak persisten di
  serverless; untuk produksi multi-user ganti `lib/storage/history.ts`
  dengan PostgreSQL/object storage (adapter-nya sudah terpisah).

## Struktur

```
app/            halaman + API routes (generate, history, providers, video)
components/     Studio UI (dashboard, studio, history, API settings)
lib/animation/  preset, prompt builder, render ffmpeg lokal
lib/ai-providers/ Replicate + fal.ai (modular, nonaktif tanpa key)
lib/storage/    history JSON + folder upload/output
lib/validation/ validasi gambar dan settings
tests/          unit test (vitest)
data/           upload/output/history runtime (gitignored)
```

Catatan stack: Next.js + TypeScript + Tailwind sesuai spek. Database awal
memakai file JSON, bukan Prisma/SQLite, supaya MVP gratis jalan tanpa
setup tambahan; batasnya jelas di bagian Deployment.

## Troubleshooting

- "ffmpeg tidak bisa dijalankan" → instal ffmpeg atau set `FFMPEG_PATH`.
- Teks pop-up tidak muncul → cek `POPUP_FONT` menunjuk file font yang ada.
- Upload ditolak → format harus JPG/PNG/WEBP asli, maks 10 MB.
- Provider nonaktif → itu memang default; isi key di `.env.local` server
  bila kamu memilih jalur berbayar.

## Lisensi

MIT.
