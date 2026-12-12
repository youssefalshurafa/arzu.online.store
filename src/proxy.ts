import NextAuth, { type NextAuthRequest } from "next-auth";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { authConfig } from "./auth.config";
import { defaultLocale, isLocale, localePath, LOCALE_COOKIE, stripLocale, type Locale } from "./lib/i18n/config";

const { auth } = NextAuth(authConfig);

/**
 * Fast first filter: /admin requires a signed-in user. The admin role itself is
 * checked against the database by every admin page and action (requireAdmin /
 * assertAdmin), because the role inside the login cookie can be out of date
 * right after an admin is invited or removed.
 */
const adminGuard = auth((req: NextAuthRequest, _event: NextFetchEvent) => {
  if (!req.auth?.user) {
    const url = new URL("/login", req.nextUrl);
    url.searchParams.set("callbackUrl", req.nextUrl.pathname + req.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
});

/** Crawlers and link-preview fetchers get the URL they asked for (keeps Arabic pages indexed and previews right). */
const BOTS = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|preview|lighthouse/i;

/**
 * A person opening a page: the browser asks for HTML. In-site navigations and prefetches
 * by Next ask for "*\/*" (Next hides their RSC headers from the proxy), and form posts aren't GETs.
 */
function isPageVisit(request: NextRequest): boolean {
  if (request.method !== "GET" && request.method !== "HEAD") return false;
  const headers = request.headers;
  if (!(headers.get("accept") ?? "").includes("text/html")) return false;
  if (headers.get("purpose") === "prefetch" || (headers.get("sec-purpose") ?? "").includes("prefetch")) return false;
  return !BOTS.test(headers.get("user-agent") ?? "");
}

/**
 * The language to show: the visitor's choice from the language switcher, else the first of
 * Arabic / English in the phone's or browser's languages (Accept-Language). Null when it
 * can't tell (e.g. a phone in French), and the page stays as linked.
 */
function preferredLocale(request: NextRequest): Locale | null {
  const chosen = request.cookies.get(LOCALE_COOKIE)?.value;
  if (isLocale(chosen)) return chosen;
  const ranked = (request.headers.get("accept-language") ?? "")
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { language: tag.trim().toLowerCase().split("-")[0], weight: q ? Number(q.slice(2)) || 0 : 1, index };
    })
    .filter((entry) => entry.language && entry.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.index - b.index);
  const match = ranked.find((entry) => isLocale(entry.language));
  return match ? (match.language as Locale) : null;
}

export function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return adminGuard(request, event);
  }

  // Canonical English URLs have no prefix: /en/shop -> /shop
  if (pathname === `/${defaultLocale}` || pathname.startsWith(`/${defaultLocale}/`)) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(defaultLocale.length + 1) || "/";
    url.search = search;
    return NextResponse.redirect(url, 308);
  }

  const isArabicPath = pathname === "/ar" || pathname.startsWith("/ar/");

  // Arabic phone → Arabic store, English phone → English store (same page).
  if (isPageVisit(request)) {
    const preferred = preferredLocale(request);
    if (preferred && preferred !== (isArabicPath ? "ar" : defaultLocale)) {
      const url = request.nextUrl.clone();
      url.pathname = localePath(preferred, stripLocale(pathname));
      url.search = search;
      const response = NextResponse.redirect(url, 307);
      response.headers.set("Cache-Control", "private, no-store");
      response.headers.set("Vary", "Accept-Language, Cookie");
      return response;
    }
  }

  // Arabic routes are already prefixed.
  if (isArabicPath) {
    return NextResponse.next();
  }

  // Everything else is English, served from /en internally.
  const url = request.nextUrl.clone();
  url.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Skip API routes, Next internals and any path with a file extension (images, favicon, robots.txt…)
  matcher: ["/((?!api|_next/static|_next/image|.*\\.[\\w]+$).*)"],
};
