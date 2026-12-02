import fs from "node:fs";
import path from "node:path";

const CONTENT_DIR = path.join(process.cwd(), "content");

let cachedGradeMd: string | null = null;
let cachedRubricJson: string | null = null;

export function getGradeMarkdown(): string {
  if (cachedGradeMd === null) {
    cachedGradeMd = fs.readFileSync(path.join(CONTENT_DIR, "grade.md"), "utf8");
  }
  return cachedGradeMd;
}

export function getRubricJsonRaw(): string {
  if (cachedRubricJson === null) {
    cachedRubricJson = fs.readFileSync(path.join(CONTENT_DIR, "rubric.json"), "utf8");
  }
  return cachedRubricJson;
}
