import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseConfig } from "@/lib/supabase/config";

// Pages you must be logged in to see.
const PROTECTED = ["/dashboard", "/today", "/actions", "/enquiries", "/prices", "/market", "/growth", "/monthly", "/start", "/ask", "/import", "/orders", "/sheets", "/settings"];

const isPrivate = (path: string) => PROTECTED.some((p) => path === p || path.startsWith(`${p}/`));

/** The sample shop's version of a page that needs an account. */
function sampleFor(path: string): string | null {
  if (path !== "/login" && path !== "/signup" && !isPrivate(path)) return null;
  return ["/login", "/signup", "/dashboard", "/sheets", "/settings"].includes(path) ? "/demo" : `/demo${path}`;
}

/** Runs before each page: keeps the login session fresh and guards private pages. */
export async function proxy(request: NextRequest) {
  const config = supabaseConfig();
  if (!config) {
    // No database yet, so there are no accounts. Everything opens in the sample shop instead.
    const sample = sampleFor(request.nextUrl.pathname);
    return sample ? NextResponse.redirect(new URL(sample, request.url)) : NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  if (!user && isPrivate(path)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
