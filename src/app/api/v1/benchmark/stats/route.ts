import { NextResponse } from "next/server";
import { getStorageMode, listSubmissions } from "@/lib/store";
import { computeAggregates } from "@/lib/stats";

export const dynamic = "force-dynamic";

export async function GET() {
  const pool = await listSubmissions();
  return NextResponse.json(
    {
      ok: true,
      storage_mode: getStorageMode(),
      aggregates: computeAggregates(pool),
    },
    {
      status: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-store",
      },
    }
  );
}
