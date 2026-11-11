import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Ctx = { supabase: { rpc: (fn: "has_role", args: { _user_id: string; _role: "admin" }) => PromiseLike<{ data: boolean | null }> }; userId: string };

async function isAdmin(ctx: Ctx) {
  const { data } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  return data === true;
}

export const getIsAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => ({ admin: await isAdmin(context as unknown as Ctx) }));

export type Member = {
  id: string;
  email: string;
  createdAt: string;
  lastSignIn: string | null;
  provider: string;
  banned: boolean;
  snippets: number;
};

export const listMembers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ members: Member[] }> => {
    if (!(await isAdmin(context as unknown as Ctx))) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const users: Member[] = [];
    for (let page = 1; page < 50; page++) {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw new Error(error.message);
      for (const u of data.users) {
        const until = (u as { banned_until?: string | null }).banned_until;
        users.push({
          id: u.id,
          email: u.email ?? "",
          createdAt: u.created_at,
          lastSignIn: u.last_sign_in_at ?? null,
          provider: String(u.app_metadata?.["provider"] ?? "email"),
          banned: !!until && new Date(until) > new Date(),
          snippets: 0,
        });
      }
      if (data.users.length < 1000) break;
    }
    const { data: rows } = await supabaseAdmin.from("snippets").select("user_id");
    const counts = new Map<string, number>();
    for (const r of rows ?? []) counts.set(r.user_id, (counts.get(r.user_id) ?? 0) + 1);
    for (const m of users) m.snippets = counts.get(m.id) ?? 0;
    return { members: users };
  });

export const setBanned = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { userId: string; banned: boolean }) => {
    if (typeof d?.userId !== "string" || typeof d?.banned !== "boolean") throw new Error("Bad input");
    return d;
  })
  .handler(async ({ data, context }) => {
    if (!(await isAdmin(context as unknown as Ctx))) throw new Error("Forbidden");
    if (data.userId === context.userId) throw new Error("You can't ban yourself");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: target } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", data.userId).eq("role", "admin");
    if (target?.length) throw new Error("Admins can't be banned");
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.userId, {
      ban_duration: data.banned ? "876000h" : "none",
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
