import { promises as fs } from "node:fs";
import path from "node:path";
import type { AnimationSettings } from "../animation/presets";

export interface JobRecord {
  id: string;
  createdAt: string;
  status: "done" | "failed";
  mode: "local-free" | "replicate" | "fal";
  settings: AnimationSettings;
  videoUrl: string | null;
  error: string | null;
}

const DATA_DIR = path.join(process.cwd(), "data");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
export const OUTPUT_DIR = path.join(DATA_DIR, "outputs");
const HISTORY_FILE = path.join(DATA_DIR, "history.json");

export async function ensureDirs() {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
}

export async function listHistory(): Promise<JobRecord[]> {
  try {
    const raw = await fs.readFile(HISTORY_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function addHistory(record: JobRecord): Promise<void> {
  await ensureDirs();
  const items = await listHistory();
  items.unshift(record);
  await fs.writeFile(HISTORY_FILE, JSON.stringify(items.slice(0, 100), null, 2));
}
