import { NextResponse } from "next/server";
import { providerStatuses } from "@/lib/ai-providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Status only — never returns key material. */
export async function GET() {
  return NextResponse.json({ providers: providerStatuses() });
}
