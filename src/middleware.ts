import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const protectedPrefixes = [
  "/home",
  "/explore",
  "/activity",
  "/croxane",
  "/onboarding",
  "/welcome",
  "/connections",
  "/network",
  "/messages",
  "/profile",
  "/posts",
  "/tokens",
  "/credits",
  "/settings",
];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET,
  });

  const isProtected = protectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (isProtected && !token) {
    const loginUrl = new URL("/login", req.nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (token && (pathname === "/login" || pathname === "/signup")) {
    return NextResponse.redirect(new URL("/home", req.nextUrl.origin));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/home/:path*",
    "/explore/:path*",
    "/activity/:path*",
    "/croxane/:path*",
    "/onboarding/:path*",
    "/welcome/:path*",
    "/connections/:path*",
    "/network/:path*",
    "/messages/:path*",
    "/api/messages/:path*",
    "/profile/:path*",
    "/posts/:path*",
    "/tokens/:path*",
    "/credits/:path*",
    "/settings/:path*",
    "/login",
    "/signup",
  ],
};
