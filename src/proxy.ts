import { NextRequest, NextResponse } from "next/server";

const APEX_HOST = "assurancefacts.org";

function getHost(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-host");
  const raw = (forwarded || request.headers.get("host") || "").split(",")[0].trim().toLowerCase();
  return raw.replace(/:\d+$/, "");
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = getHost(request);

  if (
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    pathname === "/icon.svg"
  ) {
    return NextResponse.next();
  }

  // Permanently route secondary/legacy domains -> assurancefacts.org using 308
  // (308 preserves POST for /api/v1/benchmark/submit; Vercel handles www <-> apex and
  // assurancedepth.org -> assurancefacts.org once DNS is verified so it can never loop.)
  if (
    host === "assurancefacts.com" ||
    host === "www.assurancefacts.com" ||
    host === "assurancedepth.com" ||
    host === "www.assurancedepth.com" ||
    host === "preview.assurancedepth.org"
  ) {
    return NextResponse.redirect(`https://${APEX_HOST}${pathname}${search}`, 308);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
