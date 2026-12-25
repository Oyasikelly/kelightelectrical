import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

// Server client — used by admin pages and server actions. Reads the login cookie,
// so every query runs as the signed-in user and Row Level Security applies.
export async function createClient() {
	const cookieStore = await cookies();
	return createServerClient(
		process.env.NEXT_PUBLIC_SUPABASE_URL!,
		process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
		{
			cookies: {
				getAll: () => cookieStore.getAll(),
				setAll: (list) => {
					try {
						list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
					} catch {
						// Called from a Server Component: cookies are read-only there. Middleware refreshes them.
					}
				},
			},
		}
	);
}

/** Throws unless the current user is the admin. Use at the top of every server action. */
export async function requireAdmin() {
	const supabase = await createClient();
	const { data: { user } } = await supabase.auth.getUser();
	if (!user) throw new Error("Not signed in.");
	const { data: isAdmin } = await supabase.rpc("is_admin");
	if (!isAdmin) throw new Error("Not authorised.");
	return { supabase, user };
}
