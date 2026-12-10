#!/usr/bin/env node
/**
 * Sync content/rubric.json and content/grade.md from AssuranceDepth/assurance-depth
 * Usage:
 *   node scripts/sync-spec.mjs                         # fetches from GitHub main
 *   node scripts/sync-spec.mjs --local ../gimble/packages/assurance-depth
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONTENT_DIR = path.resolve(__dirname, "..", "content");
const BASE_URL = "https://raw.githubusercontent.com/AssuranceDepth/assurance-depth/main";
const FILES = [
  "rubric.json",
  "grade.md",
  "grade-hipaa.md",
  "grade-pentest.md",
  "grade-trust-center.md",
];

const localIdx = process.argv.indexOf("--local");
const localDir = localIdx !== -1 ? process.argv[localIdx + 1] : null;

fs.mkdirSync(CONTENT_DIR, { recursive: true });

for (const file of FILES) {
  let text;
  if (localDir) {
    text = fs.readFileSync(path.resolve(localDir, file), "utf8");
  } else {
    const res = await fetch(`${BASE_URL}/${file}`);
    if (!res.ok) throw new Error(`Failed to fetch ${file}: HTTP ${res.status}`);
    text = await res.text();
  }
  if (file.endsWith(".json")) {
    JSON.parse(text);
  }
  fs.writeFileSync(path.join(CONTENT_DIR, file), text, "utf8");
  console.log(`Synced content/${file} (${text.length} bytes)`);
}
