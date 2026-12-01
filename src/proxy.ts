import NextAuth, { type NextAuthRequest } from "next-auth";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { authConfig } from "./auth.config";
import { defaultLocale } from "./lib/i18n/config";

const { auth } = NextAuth(authConfig);

/** Optimistic admin check from the JWT; every admin page and action re-checks on the server. */
const adminGuard = auth((req: NextAuthRequest, _event: NextFetchEvent) => {
  const user = req.auth?.user;
  if (!user) {
    const url = new URL("/login", req.nextUrl);
    url.searchParams.set("callbackUrl", req.nextUrl.pathname + req.nextUrl.search);
    return NextResponse.redirect(url);
  }
  if (user.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/", req.nextUrl));
  }
  return NextResponse.next();
});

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

  // Arabic routes are already prefixed.
  if (pathname === "/ar" || pathname.startsWith("/ar/")) {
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
