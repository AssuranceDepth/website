export const PREVIEW_COOKIE_NAME = "ad_preview_session";

function toHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function constantTimeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  const len = Math.max(ab.length, bb.length);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < len; i++) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

export async function derivePreviewCookieToken(passcode: string, secret?: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = secret && secret.length > 0 ? secret : `assurance-depth-preview:${passcode}`;
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(keyMaterial),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`v1:${passcode}`));
  return toHex(sig);
}

export async function isValidPreviewCookie(
  cookieValue: string | undefined,
  passcode: string,
  secret?: string
): Promise<boolean> {
  if (!cookieValue || !passcode) return false;
  const expected = await derivePreviewCookieToken(passcode, secret);
  return constantTimeEqual(cookieValue, expected);
}
