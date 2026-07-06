import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";

function createMockBuilder(): any {
  const mock: any = new Proxy(() => {}, {
    get(target, prop) {
      if (prop === "then") {
        return (onfulfilled: any) => Promise.resolve({ data: [], error: null }).then(onfulfilled);
      }
      if (prop === "single") {
        return () => Promise.resolve({ data: null, error: null });
      }
      return () => mock;
    },
    apply(target, thisArg, argList) {
      return mock;
    }
  });
  return mock;
}

/**
 * Supabase client for use in Server Components, Server Actions, and
 * Route Handlers. Reads/writes auth cookies via next/headers.
 */
export async function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  if (url.includes("xyz.supabase.co") || key.includes("mock")) {
    return {
      from: () => createMockBuilder(),
      auth: {
        getUser: () => Promise.resolve({ data: { user: null }, error: null }),
      },
    } as any;
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(
    url,
    key,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: any) {
          try {
            cookiesToSet.forEach(({ name, value, options }: any) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component — safe to ignore when
            // middleware is refreshing the session.
          }
        },
      },
    }
  );
}

/**
 * Admin client using the service role key. NEVER import this into
 * client-facing code paths — server-only (Route Handlers / Server Actions
 * that have already verified the caller is a core-committee member).
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;

  if (url.includes("xyz.supabase.co") || key.includes("mock")) {
    return {
      from: () => createMockBuilder(),
      rpc: () => Promise.resolve({ data: null, error: null }),
    } as any;
  }

  return createSupabaseClient<Database>(
    url,
    key,
    { auth: { persistSession: false } }
  );
}
