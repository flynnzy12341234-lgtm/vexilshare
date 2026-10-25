import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateInput } from "@/lib/ai-code";

// Signed-in members only: each generation is a billed AI request.
export const generateCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => generateInput.parse(input))
  .handler(async ({ data }) => {
    const { generateBrowserCode } = await import("@/lib/ai-code.server");
    const generated = await generateBrowserCode(getRequest(), data.prompt, data.category);
    return { ...generated, language: "html", category: data.category };
  });
