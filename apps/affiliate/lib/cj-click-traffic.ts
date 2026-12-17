import { hasQaParameters } from "../../../shared/analytics-traffic";
import { knownAutomation } from "./commerce-events";

export function shouldRecordCjClick(request: Request) {
  try {
    // HEAD and speculative fetches can exercise the GET route without a user
    // choosing the merchant. Keep the redirect response but do not record them.
    if (request.method !== "GET") return false;
    if (["purpose", "sec-purpose", "x-purpose", "x-moz"].some(name => /(?:prefetch|prerender|preview)/i.test(request.headers.get(name) || ""))) return false;
    if (["next-router-prefetch", "x-middleware-prefetch"].some(name => request.headers.get(name) === "1")) return false;
    const url = new URL(request.url);
    const host = new URL(`https://${request.headers.get("host") || url.host}`).hostname;
    if (host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".localhost")) return false;
    if (hasQaParameters(url.search) || knownAutomation(request.headers.get("user-agent") || "")) return false;
    const referer = request.headers.get("referer");
    return !referer || !hasQaParameters(new URL(referer).search);
  } catch {
    return false;
  }
}
