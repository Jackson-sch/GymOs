"use client";

import { useCallback, useContext, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { UserContext } from "@/components/shared/UserProvider";
import type { SessionUser } from "@/lib/security";

export function useUser() {
  const context = useContext(UserContext);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (context) return;
    refresh();
    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setUser(null);
        setLoading(false);
      } else if (
        event === "SIGNED_IN" ||
        event === "USER_UPDATED" ||
        event === "TOKEN_REFRESHED"
      ) {
        refresh();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [context, refresh]);

  return context ?? { user, loading, refresh };
}
