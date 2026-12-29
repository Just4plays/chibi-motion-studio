import { NextResponse } from "next/server";
import { listHistory } from "@/lib/storage/history";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ jobs: await listHistory() });
}
