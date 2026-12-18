import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isAuthPage = path.startsWith("/login");
  const isPublic = isAuthPage || path === "/";

  // Token rusak -> paksa logout & clear cookies
  if (
    error &&
    (error.message.includes("refresh_token_not_found") ||
      error.message.includes("Invalid Refresh Token") ||
      error.code === "refresh_token_not_found")
  ) {
    const loginResponse = NextResponse.redirect(new URL("/login", request.url));
    request.cookies.getAll().forEach((c) => {
      if (c.name.startsWith("sb-")) {
        loginResponse.cookies.delete(c.name);
      }
    });
    return loginResponse;
  }

  // Rate limit -> jangan loop
  if (error && error.code === "over_request_rate_limit") {
    if (!isPublic) {
      return NextResponse.redirect(new URL("/login?error=rate_limit", request.url));
    }
    return response;
  }

  if (!user && !isPublic) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (user && isAuthPage) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Skip query profiles.role kalau path sudah pasti boleh diakses hr_approver
  if (user) {
    const allowedPaths = ["/", "/dashboard", "/reviews", "/profile"];
    const isAllowed = allowedPaths.some(
      (p) => path === p || (p !== "/" && path.startsWith(p + "/"))
    );
    const isReportView = /^\/report\/[a-f0-9-]+$/.test(path);

    if (!isAllowed && !isReportView) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profile?.role === "hr_approver") {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/dashboard/:path*",
    "/chat/:path*",
    "/report/:path*",
    "/reports/:path*",
    "/recap/:path*",
    "/reminder/:path*",
    "/audit/:path*",
    "/users/:path*",
    "/profile/:path*",
    "/trash/:path*",
    "/reviews/:path*",
  ],
};