import { NextResponse } from "next/server";
import { getGradeMarkdownFile } from "@/lib/grade-md";

export const dynamic = "force-static";

export function GET() {
  return new NextResponse(getGradeMarkdownFile("grade-trust-center.md"), {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
    },
  });
}
