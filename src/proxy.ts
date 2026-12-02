import { NextRequest, NextResponse } from "next/server";
import {
  constantTimeEqual,
  isValidPreviewCookie,
  PREVIEW_COOKIE_NAME,
} from "./lib/preview-auth";

const APEX_HOST = "assurancedepth.org";
const PREVIEW_HOST = "preview.assurancedepth.org";

function getHost(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-host");
  const raw = (forwarded || request.headers.get("host") || "").split(",")[0].trim().toLowerCase();
  return raw.replace(/:\d+$/, "");
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = getHost(request);

  // Skip Next.js internals & static assets
  if (
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    pathname === "/icon.svg"
  ) {
    return NextResponse.next();
  }

  // 1. Always 301 assurancedepth.com / www.* -> https://assurancedepth.org
  if (
    host === "assurancedepth.com" ||
    host === "www.assurancedepth.com" ||
    host === "www.assurancedepth.org"
  ) {
    return NextResponse.redirect(`https://${APEX_HOST}${pathname}${search}`, 301);
  }

  const siteMode = (process.env.SITE_MODE || "prelaunch").toLowerCase();
  const isLive = siteMode === "live";

  // 2. When live: redirect preview.* -> apex and serve everything openly
  if (isLive) {
    if (host === PREVIEW_HOST) {
      return NextResponse.redirect(`https://${APEX_HOST}${pathname}${search}`, 301);
    }
    return NextResponse.next();
  }

  // 3. Pre-launch mode on public apex (assurancedepth.org): show minimal holding card
  if (host === APEX_HOST) {
    if (pathname === "/robots.txt" || pathname === "/holding") {
      return NextResponse.next();
    }
    const url = request.nextUrl.clone();
    url.pathname = "/holding";
    const res = NextResponse.rewrite(url);
    res.headers.set("X-Robots-Tag", "index, follow");
    return res;
  }

  // 4. Pre-launch preview host (preview.assurancedepth.org, *.vercel.app, or localhost with PREVIEW_PASSCODE)
  const passcode = (process.env.PREVIEW_PASSCODE || "").trim();
  const cookieSecret = process.env.PREVIEW_COOKIE_SECRET;

  const attachNoIndex = (res: NextResponse) => {
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  };

  if (
    pathname === "/robots.txt" ||
    pathname === "/preview-gate" ||
    pathname === "/api/preview-auth" ||
    pathname === "/holding"
  ) {
    return attachNoIndex(NextResponse.next());
  }

  // If no passcode configured (e.g. local dev without .env), allow straight through with noindex
  if (!passcode) {
    return attachNoIndex(NextResponse.next());
  }

  const cookieToken = request.cookies.get(PREVIEW_COOKIE_NAME)?.value;
  const headerPasscode = request.headers.get("x-preview-passcode") || "";

  const authed =
    (await isValidPreviewCookie(cookieToken, passcode, cookieSecret)) ||
    (headerPasscode.length > 0 && constantTimeEqual(headerPasscode, passcode));

  if (authed) {
    return attachNoIndex(NextResponse.next());
  }

  // Block unauthenticated API/raw endpoints with 401; redirect HTML routes to branded gate
  if (
    pathname.startsWith("/api/") ||
    pathname === "/grade.md" ||
    pathname === "/llms.txt" ||
    pathname === "/rubric.json"
  ) {
    return attachNoIndex(
      NextResponse.json(
        {
          error: "Preview authentication required.",
          hint: "Visit https://preview.assurancedepth.org to unlock, or pass X-Preview-Passcode.",
        },
        { status: 401 }
      )
    );
  }

  const gateUrl = request.nextUrl.clone();
  gateUrl.pathname = "/preview-gate";
  gateUrl.search = pathname && pathname !== "/" ? `?next=${encodeURIComponent(pathname + search)}` : "";
  return attachNoIndex(NextResponse.redirect(gateUrl, 307));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
