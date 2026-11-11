import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null));
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return { user, ready };
}

export const CATEGORIES = ["websites", "games", "tools"] as const;
export type Category = (typeof CATEGORIES)[number];

// Signed-in members always land on the games tab; visitors see everything.
export function defaultCategory(signedIn: boolean): Category | null {
  return signedIn ? "games" : null;
}
