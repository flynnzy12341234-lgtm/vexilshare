import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Reads the signed-in member's saved dark mode choice. Returns null when the
// account has never picked one, so the caller can adopt this device's value.
export const getThemePreference = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("user_settings")
      .select("dark_mode")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return { darkMode: data ? Boolean(data.dark_mode) : null };
  });

// Reads the signed-in member's saved language ("en" | "es"). Returns null
// when the account has never picked one, so the caller can adopt this
// device's current choice.
export const getLanguagePreference = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("user_settings")
      .select("language")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    const language = data?.language;
    return { language: language === "en" || language === "es" ? language : null };
  });

// Stores the signed-in member's language so it follows them to other devices.
export const saveLanguagePreference = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { language: string }) => ({
    language: input.language === "es" ? "es" : "en",
  }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("user_settings")
      .upsert(
        {
          user_id: userId,
          language: data.language,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Stores the signed-in member's choice so it follows them to other devices.
export const saveThemePreference = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { darkMode: boolean }) => ({
    darkMode: Boolean(input.darkMode),
  }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("user_settings")
      .upsert(
        {
          user_id: userId,
          dark_mode: data.darkMode,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
    if (error) throw new Error(error.message);
    return { ok: true };
  });
