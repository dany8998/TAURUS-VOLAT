import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/** Routes that require a signed-in (and therefore verified) user. */
const PROTECTED_PREFIXES = [
  "/esplora",
  "/opere",
  "/libri",
  "/prestiti",
  "/profilo",
  "/impostazioni",
  "/admin",
];

/** Auth pages a signed-in user should not see again. */
const AUTH_PAGES = ["/accedi", "/registrati"];

function matches(pathname: string, prefixes: string[]) {
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * Refreshes the Supabase session cookie and performs optimistic redirects.
 * Real authorisation is enforced by RLS in the database.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    // Not configured yet (e.g. first Vercel deploy): public pages still work,
    // protected pages send the visitor to the sign-in page.
    if (matches(request.nextUrl.pathname, PROTECTED_PREFIXES)) {
      return redirectKeepingCookies(request, response, "/accedi");
    }
    return response;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) =>
          response.headers.set(key, value),
        );
      },
    },
  });

  // Do not run code between createServerClient and getClaims():
  // getClaims() validates the JWT and refreshes the session if needed.
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims?.sub);
  const { pathname } = request.nextUrl;

  if (!isSignedIn && matches(pathname, PROTECTED_PREFIXES)) {
    return redirectKeepingCookies(request, response, "/accedi", pathname);
  }
  if (isSignedIn && matches(pathname, AUTH_PAGES)) {
    return redirectKeepingCookies(request, response, "/esplora");
  }

  return response;
}

function redirectKeepingCookies(
  request: NextRequest,
  response: NextResponse,
  to: string,
  next?: string,
) {
  const target = request.nextUrl.clone();
  target.pathname = to;
  target.search = next ? `?next=${encodeURIComponent(next)}` : "";
  const redirect = NextResponse.redirect(target);
  response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
  return redirect;
}
