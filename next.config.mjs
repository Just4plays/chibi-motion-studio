/** @type {import('next').NextConfig} */
const nextConfig = {
  // Local ffmpeg rendering needs a real Node server (self-host / local).
  // On serverless hosts without ffmpeg the API returns a clear error and
  // the UI stays in clearly-labelled demo mode. It never fakes a video.
  serverExternalPackages: [],
};
export default nextConfig;
