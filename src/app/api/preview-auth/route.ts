import { NextRequest, NextResponse } from "next/server";
import {
  constantTimeEqual,
  derivePreviewCookieToken,
  PREVIEW_COOKIE_NAME,
} from "@/lib/preview-auth";

export async function POST(request: NextRequest) {
  const expected = (process.env.PREVIEW_PASSCODE || "").trim();
  if (!expected) {
    return NextResponse.json({ ok: true, redirectTo: "/" });
  }

  let body: { passcode?: unknown; next?: unknown };
  try {
    body = (await request.json()) as { passcode?: unknown; next?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const submitted = typeof body.passcode === "string" ? body.passcode.trim() : "";
  if (!submitted || !constantTimeEqual(submitted, expected)) {
    return NextResponse.json(
      { ok: false, error: "Incorrect reviewer passcode." },
      { status: 401 }
    );
  }

  const nextPath =
    typeof body.next === "string" &&
    body.next.startsWith("/") &&
    !body.next.startsWith("//")
      ? body.next
      : "/";

  const isHttps =
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https";

  const token = await derivePreviewCookieToken(expected, process.env.PREVIEW_COOKIE_SECRET);
  const res = NextResponse.json({ ok: true, redirectTo: nextPath });
  res.cookies.set(PREVIEW_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 14, // 14 days
  });
  return res;
}
