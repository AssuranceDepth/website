"use client";

import { useState } from "react";

export function CopyPromptButton({ promptText }: { promptText: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback for restricted clipboard contexts
      const ta = document.createElement("textarea");
      ta.value = promptText;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  }

  return (
    <button type="button" className="btn btn-primary" onClick={handleCopy}>
      {copied ? "Copied full grade.md prompt ✓" : "Copy Grading Prompt (/grade.md)"}
    </button>
  );
}
