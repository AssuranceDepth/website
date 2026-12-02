import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { BenchmarkClient } from "@/components/BenchmarkClient";

export const metadata = {
  title: "Benchmark — Assurance Depth",
  description:
    "Submit anonymized assurance-depth.benchmark.v1 metadata (zero PDF text, zero vendor names) to unlock live industry percentiles.",
};

export default function BenchmarkPage() {
  return (
    <main className="container">
      <SiteHeader active="benchmark" />
      <BenchmarkClient />
      <SiteFooter />
    </main>
  );
}
