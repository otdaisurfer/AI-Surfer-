import { useEffect, useState } from "react";
import { supabase } from '../lib/supabase';

export function useRealtimeUsers(email: string | null) {
  const [tier, setTier] = useState("free");

  useEffect(() => {
    if (!email) return;

    const channel = supabase
      .channel("tier-live")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "users",
          filter: `email=eq.${email}`,
        },
        (payload) => {
          const newTier = "tier" in payload.new ? payload.new.tier : undefined;
          if (typeof newTier === "string" && newTier) setTier(newTier);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [email]);

  return tier;
}
