import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Ctx = {
  supabase: {
    rpc: ((fn: "has_role", args: { _user_id: string; _role: "admin" }) => PromiseLike<{ data: boolean | null }>) &
      ((fn: "session_active") => PromiseLike<{ data: boolean | null }>);
  };
  userId: string;
};

// Admin power requires both the role and a session that hasn't been revoked.
async function isAdmin(ctx: Ctx) {
  const [{ data: role }, { data: live }] = await Promise.all([
    ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" }),
    ctx.supabase.rpc("session_active"),
  ]);
  return role === true && live === true;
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
  bannedUntil: string | null;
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
          bannedUntil: until && new Date(until) > new Date() ? until : null,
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
  .inputValidator((d: { userId: string; banned: boolean; hours?: number }) => {
    if (typeof d?.userId !== "string" || typeof d?.banned !== "boolean") throw new Error("Bad input");
    if (d.hours !== undefined && (!Number.isInteger(d.hours) || d.hours < 1 || d.hours > 876000)) throw new Error("Bad duration");
    return d;
  })
  .handler(async ({ data, context }) => {
    if (!(await isAdmin(context as unknown as Ctx))) throw new Error("Forbidden");
    if (data.userId === context.userId) throw new Error("You can't ban yourself");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: target } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", data.userId).eq("role", "admin");
    if (target?.length) throw new Error("Admins can't be banned");
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.userId, {
      ban_duration: data.banned ? `${data.hours ?? 876000}h` : "none",
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

async function requireAdmin(context: unknown) {
  if (!(await isAdmin(context as Ctx))) throw new Error("Forbidden");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export const listMemberSnippets = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { userId: string }) => {
    if (typeof d?.userId !== "string") throw new Error("Bad input");
    return d;
  })
  .handler(async ({ data, context }) => {
    const admin = await requireAdmin(context);
    const { data: rows, error } = await admin.from("snippets").select("id,title,category,created_at").eq("user_id", data.userId).order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return { snippets: rows ?? [] };
  });

export const deleteSnippets = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { userId: string; snippetId?: string }) => {
    if (typeof d?.userId !== "string" || (d.snippetId !== undefined && typeof d.snippetId !== "string")) throw new Error("Bad input");
    return d;
  })
  .handler(async ({ data, context }) => {
    const admin = await requireAdmin(context);
    let q = admin.from("snippets").delete().eq("user_id", data.userId);
    if (data.snippetId) q = q.eq("id", data.snippetId);
    const { error } = await q;
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const forceSignOut = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { userId: string }) => {
    if (typeof d?.userId !== "string") throw new Error("Bad input");
    return d;
  })
  .handler(async ({ data, context }) => {
    const admin = await requireAdmin(context);
    if (data.userId === context.userId) throw new Error("You can't sign yourself out");
    const { error } = await admin.auth.admin.signOut(data.userId, "global");
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const resetMemberPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { userId: string }) => {
    if (typeof d?.userId !== "string") throw new Error("Bad input");
    return d;
  })
  .handler(async ({ data, context }) => {
    const admin = await requireAdmin(context);
    const { data: found, error: lookupError } = await admin.auth.admin.getUserById(data.userId);
    const email = found?.user?.email;
    if (lookupError || !email) throw new Error("Member not found");
    const { error } = await admin.auth.resetPasswordForEmail(email);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export type AllSnippet = { id: string; title: string; category: string; created_at: string; user_id: string; email: string };

export const listAllSnippets = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ snippets: AllSnippet[] }> => {
    const admin = await requireAdmin(context);
    const { data: rows, error } = await admin
      .from("snippets")
      .select("id,title,category,created_at,user_id")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    const emails = new Map<string, string>();
    for (let page = 1; page < 50; page++) {
      const { data, error: uerr } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (uerr) throw new Error(uerr.message);
      for (const u of data.users) emails.set(u.id, u.email ?? "");
      if (data.users.length < 1000) break;
    }
    return { snippets: (rows ?? []).map((r) => ({ ...r, email: emails.get(r.user_id) ?? "deleted member" })) };
  });

export const deleteAnySnippet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { snippetId: string }) => {
    if (typeof d?.snippetId !== "string") throw new Error("Bad input");
    return d;
  })
  .handler(async ({ data, context }) => {
    const admin = await requireAdmin(context);
    const { error } = await admin.from("snippets").delete().eq("id", data.snippetId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { userId: string }) => {
    if (typeof d?.userId !== "string") throw new Error("Bad input");
    return d;
  })
  .handler(async ({ data, context }) => {
    const admin = await requireAdmin(context);
    if (data.userId === context.userId) throw new Error("You can't delete yourself");
    const { data: target } = await admin.from("user_roles").select("role").eq("user_id", data.userId).eq("role", "admin");
    if (target?.length) throw new Error("Admins can't be deleted");
    await admin.from("snippets").delete().eq("user_id", data.userId);
    await admin.from("user_settings").delete().eq("user_id", data.userId);
    const { error } = await admin.auth.admin.deleteUser(data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
