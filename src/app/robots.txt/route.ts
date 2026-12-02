import { NextRequest, NextResponse } from "next/server";

export function GET(request: NextRequest) {
  const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "")
    .split(",")[0]
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, "");
  const isLive = (process.env.SITE_MODE || "prelaunch").toLowerCase() === "live";

  const allowIndex = isLive && host === "assurancedepth.org";
  const body = allowIndex
    ? "User-agent: *\nAllow: /\n"
    : "User-agent: *\nDisallow: /\n";

  return new NextResponse(body, {
    status: 200,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
