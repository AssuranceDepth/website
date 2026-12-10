# AssuranceFacts.org Website

Public web application and NDA-safe benchmark API for the open **Assurance Facts Standard (Depth `D1`–`D4`)** — grounded in AICPA SSAE 18 / AT-C Section 205.

- **Spec & Downloadable Skill Repo:** [`AssuranceDepth/assurance-depth`](https://github.com/AssuranceDepth/assurance-depth)
- **Licenses:** Rubric (`content/rubric.json`, `content/grade*.md`) under **CC BY-SA 4.0**; application & API code under **MIT**.
- **Transparency:** Initiated by Gimble; calibrated with independent security leaders, TPRM practitioners, GRC engineers, and assurance professionals.

## Endpoints

| Route | Purpose |
|---|---|
| `GET /` | Overview, Two-Axis Opinion × Depth risk-tier table (`D1`–`D4`), 6 AT-C 205 dimensions, workflows, and manifesto |
| `GET /grade.md` | Raw canonical Markdown grading prompt (`text/markdown; charset=utf-8`, multi-artifact routing) |
| `GET /grade-hipaa.md` | Raw SOC 2 + HIPAA Markdown grading prompt (`text/markdown; charset=utf-8`) |
| `GET /grade-pentest.md` | Raw Penetration Test Markdown grading prompt (`text/markdown; charset=utf-8`) |
| `GET /grade-trust-center.md` | Raw Live Trust Center & PAP Trust Facts Markdown grading prompt (`text/markdown; charset=utf-8`) |
| `GET /llms.txt` | Raw canonical Markdown grading prompt (`text/markdown; charset=utf-8`) |
| `GET /rubric.json` | Machine-readable rubric & schema (`application/json; charset=utf-8`) |
| `GET /benchmark` | Paste-to-Benchmark UI with fail-closed client & server NDA privacy guard |
| `POST /api/v1/benchmark/submit` | Strict allowlist validator + give-to-get percentile endpoint (single report or portfolio batch) |
| `GET /api/v1/benchmark/stats` | Aggregate pool count and unlocked market distributions |

## Deploying on Vercel + Porkbun DNS

1. Import `AssuranceDepth/website` in Vercel.
2. *(Optional, recommended for persistent benchmarks)* Connect **Upstash Redis** from Vercel Marketplace (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`). Without it, `/api/v1/benchmark/submit` runs cleanly in ephemeral mode.
3. Attach `assurancefacts.org` and `assurancefacts.com` in Vercel (`assurancefacts.com` and legacy `assurancedepth.*` domains 308-redirect to `assurancefacts.org`).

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
