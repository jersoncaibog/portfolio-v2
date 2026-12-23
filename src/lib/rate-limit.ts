// Per visitor, per server instance: it slows down spam, nothing more.
export function rateLimit(max: number, windowMs = 10 * 60 * 1000) {
  const visits = new Map<string, number[]>();

  return function tooMany(request: Request, now = Date.now()) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    // Forget visitors whose window has passed, so the map can't grow forever.
    if (visits.size > 1000) {
      for (const [key, times] of visits) if (now - times[times.length - 1] > windowMs) visits.delete(key);
    }
    const recent = (visits.get(ip) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) return true;
    visits.set(ip, [...recent, now]);
    return false;
  };
}

// Browsers always send Origin on a POST, so this keeps other sites from using our routes.
export function fromThisSite(request: Request) {
  const origin = request.headers.get("origin");
  return !!origin && URL.parse(origin)?.host === request.headers.get("host");
}
