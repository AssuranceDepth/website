# AssuranceDepth.org Website

Public web application and NDA-safe benchmark API for the open **Assurance Depth Standard (`D1`–`D4`)** — grounded in AICPA SSAE 18 / AT-C Section 205.

- **Spec & Local Skill Repo:** [`AssuranceDepth/assurance-depth`](https://github.com/AssuranceDepth/assurance-depth)
- **Licenses:** Rubric (`content/rubric.json`, `content/grade.md`) under **CC BY-SA 4.0**; application & API code under **MIT**.
- **Transparency:** Initiated by Gimble; calibrated with independent security leaders, TPRM practitioners, GRC engineers, and assurance professionals.

## Endpoints

| Route | Purpose |
|---|---|
| `GET /` | Overview, Two-Axis Opinion × Depth risk-tier table (`D1`–`D4`), 6 AT-C 205 dimensions, workflows, and manifesto |
| `GET /grade.md` | Raw canonical Markdown grading prompt (`text/markdown; charset=utf-8`) |
| `GET /llms.txt` | Raw canonical Markdown grading prompt (`text/markdown; charset=utf-8`) |
| `GET /rubric.json` | Machine-readable rubric & schema (`application/json; charset=utf-8`) |
| `GET /benchmark` | Paste-to-Benchmark UI with fail-closed client & server NDA privacy guard |
| `POST /api/v1/benchmark/submit` | Strict allowlist validator + give-to-get percentile endpoint (single report or portfolio batch) |
| `GET /api/v1/benchmark/stats` | Aggregate pool count and unlocked market distributions |

## Pre-Launch Mode vs. Public Launch

Configured via environment variables (see `.env.example`):

- **Pre-Launch (`SITE_MODE=prelaunch`, default):**
  - `assurancedepth.org` serves a minimal holding card (*v1.0 in Founding Review*).
  - `assurancedepth.com` permanently redirects (`301`) to `assurancedepth.org`.
  - `preview.assurancedepth.org` serves the full site behind a branded single-passcode gate (`PREVIEW_PASSCODE`) with `X-Robots-Tag: noindex, nofollow` and `Disallow: /` in `/robots.txt`.
  - Copy Grading Prompt works directly in-browser from bundled `content/grade.md` so reviewers never need an unauthenticated URL fetch.
- **Public Launch (`SITE_MODE=live`):**
  - `assurancedepth.org` serves the full site openly and indexable.
  - `preview.assurancedepth.org` permanently redirects (`301`) to `assurancedepth.org`.

## Deploying on Vercel + Porkbun DNS

1. Import `AssuranceDepth/website` in Vercel.
2. Add environment variables in Vercel Project Settings:
   - `SITE_MODE=prelaunch`
   - `PREVIEW_PASSCODE=<your-reviewer-passcode>` (e.g. `founding-v09`)
   - *(Optional, recommended for persistent benchmarks)* Connect **Upstash Redis** from Vercel Marketplace (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`). Without it, `/api/v1/benchmark/submit` runs cleanly in ephemeral preview mode.
3. Attach custom domains in Vercel:
   - `assurancedepth.org`
   - `preview.assurancedepth.org`
   - `assurancedepth.com` (auto-301s to `assurancedepth.org`)
4. In Porkbun DNS:
   - `assurancedepth.org` → `A` `76.76.21.21` (or Vercel's recommended apex IP)
   - `preview.assurancedepth.org` → `CNAME` `cname.vercel-dns.com`
   - `assurancedepth.com` → `A` `76.76.21.21`

## Local Development

```bash
npm install
npm test
npm run typecheck
npm run dev
```

To pull updated `rubric.json` and `grade.md` from `AssuranceDepth/assurance-depth`:

```bash
npm run sync:spec
```
