"use client";

import { FormEvent, useState } from "react";
import { useSearchParams } from "next/navigation";

export function PreviewGateClient() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/preview-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode, next: nextPath }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Incorrect reviewer passcode.");
        return;
      }
      window.location.assign(data.redirectTo || "/");
    } catch {
      setError("Network error while verifying passcode.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label
        htmlFor="passcode"
        className="eyebrow"
        style={{ display: "block", marginBottom: 6 }}
      >
        REVIEWER PASSCODE
      </label>
      <input
        id="passcode"
        type="password"
        autoFocus
        autoComplete="off"
        className="text-input"
        placeholder="Enter founding reviewer passcode"
        value={passcode}
        onChange={(e) => setPasscode(e.target.value)}
      />
      <button
        type="submit"
        className="btn btn-primary"
        style={{ width: "100%", marginTop: 12 }}
        disabled={loading || !passcode.trim()}
      >
        {loading ? "Verifying…" : "Enter Preview →"}
      </button>
      {error && (
        <div className="status-box status-err" style={{ marginTop: 12 }}>
          {error}
        </div>
      )}
    </form>
  );
}
