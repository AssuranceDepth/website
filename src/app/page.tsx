import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { CopyPromptButton } from "@/components/CopyPromptButton";
import { AssuranceFactsShowcase } from "@/components/AssuranceFactsShowcase";
import { getGradeMarkdown } from "@/lib/grade-md";
import { LEVEL_META, RUBRIC, SAMPLE_SUBMISSION, type DepthLevelCode } from "@/lib/spec";

const DEPTH_ORDER: DepthLevelCode[] = ["D4", "D3", "D2", "D1"];

export default function HomePage() {
  const gradeMd = getGradeMarkdown();

  return (
    <main className="container">
      <SiteHeader active="home" />

      {/* HERO */}
      <section className="panel">
        <div className="eyebrow">OPEN STANDARD · v{RUBRIC.rubric_version} · AICPA AT-C 205 · BYO-AI · ZERO UPLOADS TO US</div>
        <h1>
          A SOC 2 opinion tells you <em>if</em> it passed.
          <br />
          <span className="dim">
            Assurance Facts tells you <em>how deeply</em> it was tested.
          </span>
        </h1>
        <p className="subhead">
          An open, vendor-neutral Nutrition Label standard (Depth <code>D1</code>–<code>D4</code>)
          and downloadable tooling that runs inside <strong>your own approved AI or agent</strong>{" "}
          (or a local model)—so security teams can match report depth to vendor risk with zero
          PDFs or report text ever uploaded to AssuranceFacts.org.
        </p>
        <div className="cta-row">
          <CopyPromptButton promptText={gradeMd} />
          <Link href="/benchmark" className="btn btn-secondary">
            Paste JSON to Benchmark →
          </Link>
        </div>
        <p className="muted small" style={{ margin: "0 0 12px 0" }}>
          Paste into your approved Claude, ChatGPT, Gemini, Bedrock/Vertex, or local-model
          session alongside any SOC 2 PDF—or download the zero-dependency Skill for 100+ page
          reports and batch vendor folders.
        </p>
        <div className="endpoints-strip">
          <a href="/grade.md">GET /grade.md</a>
          <span>·</span>
          <a href="/llms.txt">GET /llms.txt</a>
          <span>·</span>
          <a href="/rubric.json">GET /rubric.json</a>
          <span>·</span>
          <a href={RUBRIC.repository} target="_blank" rel="noreferrer">
            Downloadable Skill (GitHub ↗)
          </a>
        </div>
      </section>

      {/* ASSURANCE FACTS DUAL-GRAPHIC SHOWCASE */}
      <AssuranceFactsShowcase />

      {/* TWO AXES: OPINION x DEPTH */}
      <section className="panel" id="rubric">
        <div className="eyebrow">TWO AXES · OPINION × COVERAGE DEPTH</div>
        <h2>Compliance isn&apos;t binary. Vendor risk isn&apos;t either.</h2>
        <p className="subhead">
          Every SOC 2 cover letter looks identical: <em>&ldquo;Unqualified Opinion.&rdquo;</em>{" "}
          <strong>Assurance Facts</strong> adds a second, objective axis beside the CPA&apos;s
          opinion—measuring evidence depth so TPRM teams can match rigor to vendor
          criticality. <strong>D2</strong> is a valid, AICPA-compliant sampled Type II audit.
        </p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Level</th>
                <th>Points &amp; Hard Floors</th>
                <th>What It Measures</th>
                <th>Intended Vendor Fit</th>
              </tr>
            </thead>
            <tbody>
              {DEPTH_ORDER.map((code) => {
                const lvl = RUBRIC.levels.find((l) => l.level === code)!;
                const meta = LEVEL_META[code];
                const pillClass = `pill pill-${code.toLowerCase()}`;
                return (
                  <tr key={code}>
                    <td>
                      <span className={pillClass}>{code}</span>
                      <div className="muted small" style={{ marginTop: 4 }}>
                        {lvl.label}
                      </div>
                    </td>
                    <td>
                      <div className="mono">
                        <strong>{meta.pointsSummary}</strong>
                      </div>
                      <div className="muted small" style={{ marginTop: 2 }}>
                        {meta.floorsSummary}
                      </div>
                    </td>
                    <td>
                      {code === "D4" &&
                        "Full-population re-performance, cross-reconciled IPE across all 5 core populations, tamper-evident/primary logs, and verified bypass closure."}
                      {code === "D3" &&
                        "Consistent primary system logs, live observation or re-performance on core controls, independent IPE extraction (3–4/5 populations), and honest exception handling. Achievable by any rigorous CPA without special software."}
                      {code === "D2" &&
                        "Standard AICPA-compliant sampled Type II engagement with mixed screenshot/log inspection and partial population reconciliation."}
                      {code === "D1" &&
                        "Point-in-time design readiness (Type I) or policy/screenshot-led testing with minimal independent technical verification."}
                    </td>
                    <td>
                      <strong>{meta.riskFit}</strong>
                      <div className="muted small" style={{ marginTop: 2 }}>
                        {meta.riskExamples}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="callout">
          <strong>Hard floors never round up.</strong> A report scoring 78/100 overall with
          unverified IPE populations (<code>population_completeness: 8</code>) is capped at{" "}
          <code>D2</code> with <code>capped_by: [&quot;population_completeness&quot;]</code>{" "}
          explicitly reported—preventing boilerplate governance points from masking thin
          technical testing.
        </div>
      </section>

      {/* SIX OBJECTIVE DIMENSIONS */}
      <section className="panel">
        <div className="eyebrow">RUBRIC.JSON · {RUBRIC.max_score} POINTS</div>
        <h2>Six Objective Dimensions Grounded in AICPA AT-C 205</h2>
        <p className="subhead">
          Every point maps directly to documented procedures in Sections 1, 3, and 4 of a
          standard SOC 2 report—anchored in AICPA&apos;s evidence reliability hierarchy (
          <em>Inquiry &lt; Inspection &lt; Observation &lt; Re-performance</em>) and IPE
          completeness.
        </p>
        <div className="dim-grid">
          {RUBRIC.dimensions.map((dim, idx) => (
            <div className="dim-card" key={dim.id}>
              <div className="dim-head">
                <h3>
                  {idx + 1}. {dim.name}
                </h3>
                <span className="dim-pts">{dim.max_points} pts</span>
              </div>
              <p className="muted small" style={{ margin: "0 0 6px 0" }}>
                {dim.summary}
              </p>
              <div className="mono muted" style={{ fontSize: 11 }}>
                Primary source: {dim.primary_section}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* TWO WORKFLOWS */}
      <section className="two-col">
        <div className="panel">
          <div className="eyebrow">WORKFLOW A · 60 SECONDS</div>
          <h2>Instant Chat Mode</h2>
          <p className="muted" style={{ fontSize: 13.5, margin: "0 0 12px 0" }}>
            Copy the full <code>grade.md</code> prompt into your organization&apos;s approved
            Claude, ChatGPT, or Gemini workspace alongside any SOC 2 PDF.
          </p>
          <p className="muted small" style={{ margin: 0 }}>
            Leads immediately with an <strong>Assurance Facts</strong> visual (Nutrition Label +
            6-Axis Polar Profile in Artifact/Canvas/HTML-capable chats, or a compact Unicode card
            in plain text), followed by the cited <code>D1</code>–<code>D4</code> brief, Section
            4 procedure mix, top concrete gaps, copy-paste vendor follow-up questions, and a
            stripped 25-line benchmark JSON block.
          </p>
        </div>

        <div className="panel">
          <div className="eyebrow">WORKFLOW B · 100+ PAGE PDFS &amp; BATCH FOLDERS</div>
          <h2>Downloadable Agent Skill (Zero Dependencies)</h2>
          <p className="muted" style={{ fontSize: 13.5, margin: "0 0 12px 0" }}>
            Download{" "}
            <a
              href={RUBRIC.repository}
              target="_blank"
              rel="noreferrer"
              style={{ textDecoration: "underline" }}
            >
              AssuranceDepth/assurance-depth
            </a>{" "}
            into Claude Code, Cursor, Codex, or Antigravity. PDF section splitting, procedure
            counting, floor-gate math, and NDA privacy stripping run locally with zero network
            calls; grading runs inside your own agent.
          </p>
          <p className="muted small" style={{ margin: 0 }}>
            Triage 50 vendor PDFs into a private local portfolio report; optionally submit
            only stripped numbers to overlay industry percentiles.
          </p>
        </div>
      </section>

      {/* GIVE-TO-GET BENCHMARK PRIVACY SPLIT */}
      <section className="panel">
        <div className="eyebrow">GIVE-TO-GET BENCHMARK · NDA-SAFE BY CONSTRUCTION</div>
        <h2>See how a report stacks up—without sharing a single word of it.</h2>
        <p className="subhead">
          Grading is always free and sends zero data to AssuranceFacts.org. To unlock live
          industry percentiles (overall, by category, org size band, window tier, scope tier,
          and report year), submit <strong>only</strong> the strictly allowlisted
          numeric/categorical fields below. Any unrecognized key is rejected fail-closed.
        </p>

        <div className="two-col">
          <div>
            <h3>What IS submitted (~25 lines)</h3>
            <p className="muted small" style={{ margin: "0 0 12px 0" }}>
              Schema version, report type, observation window days, in-scope criteria, coarse
              vendor category, optional org size band &amp; report year, Depth Level, total
              score, floor caps, 6 integer dimension scores, and 7 aggregate Section 4
              counts/percentages.
            </p>
            <h3>What is NEVER submitted (hard-blocked)</h3>
            <p className="muted small" style={{ margin: "0 0 14px 0" }}>
              Zero PDF files or text excerpts · Zero quotes or control narratives · Zero
              vendor names or domains · Zero CPA firm names · Zero file paths or raw PDF
              hashes.
            </p>
            <Link href="/benchmark" className="btn btn-primary btn-sm">
              Open Paste-to-Benchmark →
            </Link>
          </div>
          <pre className="pre-json">{JSON.stringify(SAMPLE_SUBMISSION, null, 2)}</pre>
        </div>
      </section>

      {/* MANIFESTO */}
      <section className="panel" id="manifesto">
        <div className="eyebrow">MANIFESTO · WHY WE STARTED ASSURANCE FACTS</div>
        <h2>Why the SOC 2 Cover Letter Isn&apos;t Enough</h2>
        <p className="subhead">
          Every week, security teams sign an NDA, open a 110-page SOC 2 Type II PDF, skim for{" "}
          <em>&ldquo;unqualified,&rdquo;</em> and hope nothing critical is buried on page 74.
          Behind identical cover letters hide vastly different audits—one backed by verified
          populations and primary system logs, another by static screenshots and unverified
          CSVs. Assurance Facts makes evidence rigor legible through four principles:
        </p>
        <div className="principle">
          <strong>1. Grade the evidence, never the firm.</strong>
          <span>
            Assurance Facts scores the documented procedures inside a specific report. It
            never ranks, endorses, or disparages CPA firms.
          </span>
        </div>
        <div className="principle">
          <strong>2. Stand on AICPA AT-C 205.</strong>
          <span>
            We are not inventing a rival framework. Every point reflects established
            attestation principles: primary evidence beats inquiry, verified IPE beats
            unverified lists, and honest remediated exceptions beat suspiciously spotless thin
            samples.
          </span>
        </div>
        <div className="principle">
          <strong>3. Match depth to risk.</strong>
          <span>
            Not every SaaS tool needs D4. D2 is a legitimate sampled audit for routine
            software; D3 and D4 give CISOs clear language when procuring high-sensitivity or
            critical infrastructure vendors.
          </span>
        </div>
        <div className="principle" style={{ marginBottom: 0 }}>
          <strong>4. Zero uploads to us by architecture.</strong>
          <span>
            NDA reports stay strictly inside your own approved AI environment (or local
            model)—no new SaaS vendor, no account, and zero PDFs ever touch
            AssuranceFacts.org. The optional benchmark enforces a strict numeric/categorical
            key allowlist.
          </span>
        </div>
      </section>

      {/* GOVERNANCE */}
      <section className="panel">
        <div className="eyebrow">GOVERNANCE &amp; TRANSPARENCY</div>
        <h2>Open Standard · v1.0 Founding Review</h2>
        <p className="muted" style={{ fontSize: 13.5, margin: 0 }}>
          The rubric specification (<code>rubric.json</code>, <code>grade.md</code>) is
          licensed under <strong>CC BY-SA 4.0</strong>; all reference scripts and site code
          are <strong>MIT</strong>. Initiated by <strong>Gimble</strong> and calibrated with
          independent security leaders, TPRM practitioners, GRC engineers, and assurance
          professionals. No proprietary tool is required to reach <code>D3</code> or{" "}
          <code>D4</code>. Questions or v1.0 review notes:{" "}
          <a href="mailto:hello@assurancefacts.org" style={{ textDecoration: "underline" }}>
            hello@assurancefacts.org
          </a>
          .
        </p>
      </section>

      <SiteFooter />
    </main>
  );
}
