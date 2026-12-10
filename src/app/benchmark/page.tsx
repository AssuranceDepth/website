import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { BenchmarkClient } from "@/components/BenchmarkClient";
import { listSubmissions } from "@/lib/store";
import { computeAggregates } from "@/lib/stats";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Benchmark — Assurance Facts",
  description:
    "Submit anonymized assurance-facts.benchmark.v1 metadata (zero PDF text, zero vendor names) to generate standardized Assurance Facts cards and unlock live industry percentiles.",
};

export default async function BenchmarkPage() {
  let initialAggregates = null;
  try {
    const pool = await listSubmissions();
    initialAggregates = computeAggregates(pool);
  } catch {
    initialAggregates = null;
  }

  return (
    <main className="container">
      <SiteHeader active="benchmark" />
      <BenchmarkClient initialAggregates={initialAggregates} />
      <SiteFooter />
    </main>
  );
}
