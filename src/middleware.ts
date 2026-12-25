import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function middleware(req: NextRequest) {
	let res = NextResponse.next({ request: req });

	const supabase = createServerClient(
		process.env.NEXT_PUBLIC_SUPABASE_URL!,
		process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
		{
			cookies: {
				getAll: () => req.cookies.getAll(),
				setAll: (list) => {
					list.forEach(({ name, value }) => req.cookies.set(name, value));
					res = NextResponse.next({ request: req });
					list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
				},
			},
		}
	);

	// getUser() verifies the session with Supabase (getSession() only trusts the cookie).
	const { data: { user } } = await supabase.auth.getUser();
	const { pathname } = req.nextUrl;
	const isLoginPage = pathname === "/admin/login";

	// Any redirect must carry the cookies Supabase just refreshed. Otherwise the browser keeps
	// the old (already rotated) token, Supabase cancels the session, and you are signed out.
	const redirectTo = (url: URL) => {
		const r = NextResponse.redirect(url);
		res.cookies.getAll().forEach((c) => r.cookies.set(c));
		return r;
	};

	let isAdmin = false;
	if (user) {
		const { data } = await supabase.rpc("is_admin");
		isAdmin = data === true;
	}

	if (!isLoginPage && !isAdmin) {
		const url = new URL("/admin/login", req.url);
		if (user) url.searchParams.set("error", "not-admin");
		else url.searchParams.set("next", pathname);
		return redirectTo(url);
	}

	if (isLoginPage && isAdmin) {
		return redirectTo(new URL("/admin", req.url));
	}

	return res;
}

export const config = {
	// Only the admin area is protected — public pages are untouched.
	matcher: ["/admin", "/admin/:path*"],
};
