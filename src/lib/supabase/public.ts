import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export function createPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  if (url.includes("xyz.supabase.co") || key.includes("mock")) {
    const createMockBuilder = (): any => {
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
    };
    return {
      from: () => createMockBuilder(),
    } as any;
  }

  return createSupabaseClient<Database>(url, key);
}
