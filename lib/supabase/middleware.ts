import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAdminEmail } from "@/lib/admin";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;

  // Legacy auth routes → landing modals
  const legacyToModal: Record<string, string> = {
    "/login": "login",
    "/signup": "signup",
    "/forgot-password": "forgot",
    "/reset-password": "reset",
    "/change-password": "change-password",
  };
  if (legacyToModal[path]) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.searchParams.set("modal", legacyToModal[path]);
    if (path === "/forgot-password" && request.nextUrl.searchParams.get("sent") === "1") {
      url.searchParams.set("sent", "1");
    }
    if (path === "/forgot-password" && request.nextUrl.searchParams.get("error")) {
      url.searchParams.set("error", request.nextUrl.searchParams.get("error")!);
    }
    return NextResponse.redirect(url);
  }

  const isProtected =
    path.startsWith("/dashboard") ||
    path.startsWith("/onboarding") ||
    path.startsWith("/check-in") ||
    path.startsWith("/admin");

  if (!user && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.searchParams.set("modal", "login");
    return NextResponse.redirect(url);
  }

  // The admin panel is for admins only — checked on every request, including in-app navigation.
  if (user && path.startsWith("/admin") && !isAdminEmail(user.email)) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Force temp-password accounts onto the landing change-password modal
  if (
    user &&
    user.user_metadata?.must_change_password === true &&
    !path.startsWith("/auth/") &&
    !(path === "/" && request.nextUrl.searchParams.get("modal") === "change-password")
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.searchParams.set("modal", "change-password");
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
