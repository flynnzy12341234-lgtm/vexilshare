import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState } from "react";
import { getIsAdmin, listMembers, setBanned, type Member } from "@/lib/admin.functions";
import { useUser } from "@/lib/auth";
import { Header } from "@/components/Header";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin — vexil" },
      { name: "description", content: "Owner-only member dashboard for vexil." },
      { property: "og:title", content: "Admin — vexil" },
      { property: "og:description", content: "Owner-only member dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

const fmt = (d: string | null) => (d ? new Date(d).toLocaleString() : "never");

function AdminPage() {
  const { user, ready } = useUser();
  const checkAdmin = useServerFn(getIsAdmin);
  const fetchMembers = useServerFn(listMembers);
  const ban = useServerFn(setBanned);
  const [state, setState] = useState<"loading" | "denied" | "ok">("loading");
  const [members, setMembers] = useState<Member[]>([]);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const r = await fetchMembers();
    setMembers(r.members);
  }, [fetchMembers]);

  useEffect(() => {
    if (!ready) return;
    if (!user) return setState("denied");
    checkAdmin()
      .then(async (r) => {
        if (!r.admin) return setState("denied");
        await load();
        setState("ok");
      })
      .catch(() => setState("denied"));
  }, [ready, user, checkAdmin, load]);

  async function toggle(m: Member) {
    if (!m.banned && !confirm(`Ban ${m.email}?`)) return;
    setMsg("");
    try {
      await ban({ data: { userId: m.id, banned: !m.banned } });
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-5xl px-6 py-8">
        <h1 className="text-2xl font-semibold">admin</h1>
        {state === "loading" && <p className="mt-4 text-muted-foreground">loading…</p>}
        {state === "denied" && (
          <p className="mt-4 text-muted-foreground">This page is only for the owner. <Link to="/" className="underline">go home</Link></p>
        )}
        {state === "ok" && (
          <>
            <div className="mt-4 flex gap-4">
              <div className="box p-4"><div className="text-3xl font-bold">{members.length}</div><div className="text-sm text-muted-foreground">members</div></div>
              <div className="box p-4"><div className="text-3xl font-bold">{members.filter((m) => m.banned).length}</div><div className="text-sm text-muted-foreground">banned</div></div>
            </div>
            {msg && <p className="mt-3 text-sm text-destructive">{msg}</p>}
            <div className="box mt-6 overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border text-left">
                  <th className="p-3">email</th><th className="p-3">joined</th><th className="p-3">last login</th><th className="p-3">via</th><th className="p-3">snippets</th><th className="p-3"></th>
                </tr></thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.id} className="border-b border-border last:border-0">
                      <td className="p-3">{m.email}{m.banned && <span className="ml-2 text-xs text-destructive">banned</span>}</td>
                      <td className="p-3 text-muted-foreground">{fmt(m.createdAt)}</td>
                      <td className="p-3 text-muted-foreground">{fmt(m.lastSignIn)}</td>
                      <td className="p-3 text-muted-foreground">{m.provider}</td>
                      <td className="p-3">{m.snippets}</td>
                      <td className="p-3 text-right">
                        {m.id !== user?.id && (
                          <button className="btn-ghost" onClick={() => toggle(m)}>{m.banned ? "unban" : "ban"}</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
