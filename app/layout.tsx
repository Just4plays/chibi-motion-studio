import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chibi Motion Studio",
  description: "Animasi lokal gratis dari gambar chibi: gerak kamera sinematik, parallax semu, pop-up teks. Provider AI berbayar opsional dan nonaktif tanpa API key.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
