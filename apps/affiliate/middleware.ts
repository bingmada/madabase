import { NextResponse, type NextRequest } from "next/server";
import moves from "./config/guide-moves.json";
import { getMarketByRouteSlug } from "./lib/markets";
import { isRetiredSite, retiredSiteResponse } from "../shared/retired-sites";

const moved = new Map(Object.entries(moves).map(([key, target]) => {
  const [site, slug] = key.split(":");
  return [(site === "pet" ? "pets" : site) + ".madabase.com/guides/" + slug, "/guides/" + target];
}));

export function middleware(request: NextRequest) {
  if (isRetiredSite(request.headers)) {
    return retiredSiteResponse(request.nextUrl.pathname, request.method);
  }
  const host = request.headers.get("host")?.toLowerCase().split(":")[0];
  if (host && request.nextUrl.pathname.startsWith("/guides/")) {
    const target = moved.get(host + request.nextUrl.pathname);
    if (target) return NextResponse.redirect("https://" + host + target + request.nextUrl.search, 308);
  }
  const routeSlug = request.nextUrl.pathname.split("/")[1];
  const market = getMarketByRouteSlug(routeSlug);
  if (!market) return NextResponse.next();

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-madabase-market", market.routeSlug);

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: ["/:path*"],
};
