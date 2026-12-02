import { NextRequest, NextResponse } from "next/server";
import { validateSubmitEnvelope } from "@/lib/validate";
import { appendSubmissions } from "@/lib/store";
import {
  computeAggregates,
  computePortfolioSummary,
  computeSinglePlacement,
} from "@/lib/stats";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Preview-Passcode",
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Request body must be valid JSON." },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const validated = validateSubmitEnvelope(rawBody);
  if (!validated.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: validated.error,
        blocked_keys: validated.blocked_keys,
        index: validated.index,
      },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const submissions = validated.items.map((i) => i.submission);
  const { storageMode, pool } = await appendSubmissions(submissions);
  const aggregates = computeAggregates(pool);

  if (validated.mode === "single_report") {
    const item = validated.items[0];
    const placement = computeSinglePlacement(pool, item.submission);
    return NextResponse.json(
      {
        ok: true,
        mode: "single_report",
        storage_mode: storageMode,
        verified: {
          depth_level: item.computed_depth_level,
          depth_label: item.computed_label,
          total_score: item.submission.total_score,
          capped_by: item.computed_capped_by,
          submission: item.submission,
        },
        placement,
        aggregates,
      },
      { status: 200, headers: CORS_HEADERS }
    );
  }

  const portfolio = computePortfolioSummary(submissions);
  const placements = validated.items.map((item) => ({
    depth_level: item.computed_depth_level,
    depth_label: item.computed_label,
    total_score: item.submission.total_score,
    capped_by: item.computed_capped_by,
    vendor_category: item.submission.vendor_category,
    placement: computeSinglePlacement(pool, item.submission),
  }));

  return NextResponse.json(
    {
      ok: true,
      mode: "portfolio_batch",
      count: submissions.length,
      storage_mode: storageMode,
      portfolio,
      items: placements,
      aggregates,
    },
    { status: 200, headers: CORS_HEADERS }
  );
}
