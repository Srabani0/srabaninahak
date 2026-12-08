/**
 * Best-effort client IP. On Vercel, `x-forwarded-for` is set by the platform and trustworthy;
 * behind other proxies make sure they overwrite (not append to) this header.
 */
export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  if (first) return first.slice(0, 64);
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real.slice(0, 64);
  return "unknown";
}
