import fs from "node:fs";
import path from "node:path";

const CONTENT_DIR = path.join(process.cwd(), "content");

const cachedMarkdown = new Map<string, string>();
let cachedRubricJson: string | null = null;

export type GradeMarkdownFile =
  | "grade.md"
  | "grade-hipaa.md"
  | "grade-pentest.md"
  | "grade-trust-center.md";

export function getGradeMarkdownFile(filename: GradeMarkdownFile): string {
  const existing = cachedMarkdown.get(filename);
  if (existing !== undefined) return existing;
  const loaded = fs.readFileSync(path.join(CONTENT_DIR, filename), "utf8");
  cachedMarkdown.set(filename, loaded);
  return loaded;
}

export function getGradeMarkdown(): string {
  return getGradeMarkdownFile("grade.md");
}

export function getRubricJsonRaw(): string {
  if (cachedRubricJson === null) {
    cachedRubricJson = fs.readFileSync(path.join(CONTENT_DIR, "rubric.json"), "utf8");
  }
  return cachedRubricJson;
}
