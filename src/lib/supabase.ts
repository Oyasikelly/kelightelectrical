import { createBrowserClient } from "@supabase/ssr";

// Browser client — used by public forms (contact, SIWES application) and the admin login page.
export const supabase = createBrowserClient(
	process.env.NEXT_PUBLIC_SUPABASE_URL!,
	process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
