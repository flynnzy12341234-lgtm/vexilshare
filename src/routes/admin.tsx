import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Fragment, useCallback, useEffect, useState } from "react";
import { deleteAnySnippet, deleteMember, deleteSnippets, forceSignOut, getIsAdmin, listAllSnippets, listMemberSnippets, listMembers, resetMemberPassword, setBanned, type AllSnippet, type Member } from "@/lib/admin.functions";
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
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [snips, setSnips] = useState<{ id: string; title: string; category: string }[]>([]);
  const fetchSnips = useServerFn(listMemberSnippets);
  const removeSnips = useServerFn(deleteSnippets);

  async function act(fn: () => Promise<unknown>) {
    setMsg("");
    setOk("");
    try { await fn(); await load(); } catch (e) { setMsg(e instanceof Error ? e.message : String(e)); }
  }
  async function inspect(m: Member) {
    if (open === m.id) return setOpen(null);
    setOpen(m.id);
    setSnips([]);
    const r = await fetchSnips({ data: { userId: m.id } });
    setSnips(r.snippets);
  }
  async function timeout(m: Member, hours: number, label: string) {
    if (!confirm(`Put ${m.email} in timeout for ${label}?`)) return;
    await act(() => ban({ data: { userId: m.id, banned: true, hours } }));
  }
  async function nuke(m: Member) {
    if (!confirm(`Delete ALL ${m.snippets} snippets by ${m.email}? This can't be undone.`)) return;
    await act(() => removeSnips({ data: { userId: m.id } }));
    if (open === m.id) setSnips([]);
  }
  async function zap(m: Member, id: string) {
    if (!confirm("Delete this snippet?")) return;
    await act(() => removeSnips({ data: { userId: m.id, snippetId: id } }));
    setSnips((s) => s.filter((x) => x.id !== id));
  }
  const removeMember = useServerFn(deleteMember);
  const kickOut = useServerFn(forceSignOut);
  const resetPw = useServerFn(resetMemberPassword);
  const fetchAll = useServerFn(listAllSnippets);
  const zapAny = useServerFn(deleteAnySnippet);
  const [ok, setOk] = useState("");
  const [allOpen, setAllOpen] = useState(false);
  const [allSnips, setAllSnips] = useState<AllSnippet[]>([]);
  const [sq, setSq] = useState("");
  const [tab, setTab] = useState<"overview" | "members" | "code">("overview");
  async function kick(m: Member) {
    if (!confirm(`Sign ${m.email} out of every device?`)) return;
    await act(() => kickOut({ data: { userId: m.id } }));
  }
  async function reset(m: Member) {
    if (!confirm(`Email a password reset link to ${m.email}?`)) return;
    setOk("");
    try {
      await resetPw({ data: { email: m.email } });
      setOk(`Password reset email sent to ${m.email}`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }
  async function toggleAll() {
    if (allOpen) return setAllOpen(false);
    setAllOpen(true);
    setMsg("");
    try {
      const r = await fetchAll();
      setAllSnips(r.snippets);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }
  async function zapAll(s: AllSnippet) {
    if (!confirm(`Delete "${s.title}" by ${s.email}?`)) return;
    await act(() => zapAny({ data: { snippetId: s.id } }));
    setAllSnips((x) => x.filter((y) => y.id !== s.id));
  }
  const filteredSnips = allSnips.filter((s) => (s.title + s.email + s.category).toLowerCase().includes(sq.toLowerCase()));
  const [sort, setSort] = useState<"joined" | "login" | "snippets">("joined");
  async function erase(m: Member) {
    if (prompt(`Type DELETE to permanently erase ${m.email} and all their code.`) !== "DELETE") return;
    await act(() => removeMember({ data: { userId: m.id } }));
  }
  function exportCsv() {
    const rows = [["email", "joined", "last login", "via", "snippets", "banned"], ...members.map((m) => [m.email, m.createdAt, m.lastSignIn ?? "", m.provider, String(m.snippets), String(m.banned)])];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "vexil-members.csv";
    a.click();
  }
  const week = Date.now() - 7 * 864e5;
  const activeWeek = members.filter((m) => m.lastSignIn && new Date(m.lastSignIn).getTime() > week).length;
  const newWeek = members.filter((m) => new Date(m.createdAt).getTime() > week).length;
  const totalSnips = members.reduce((n, m) => n + m.snippets, 0);
  const key = (m: Member) => sort === "snippets" ? m.snippets : new Date((sort === "login" ? m.lastSignIn : m.createdAt) ?? 0).getTime();
  const shown = members.filter((m) => m.email.toLowerCase().includes(q.toLowerCase())).sort((a, b) => key(b) - key(a));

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
            <div role="tablist" className="mt-4 flex flex-wrap gap-2 border-b border-border pb-3 text-sm">
              {(["overview", "members", "code"] as const).map((t) => (
                <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "btn-box" : "btn-ghost"}
                  onClick={() => { setTab(t); if (t === "code" && !allOpen) toggleAll(); }}>{t}</button>
              ))}
            </div>
            {msg && <p className="mt-3 text-sm text-destructive">{msg}</p>}
            {ok && <p className="mt-3 text-sm">{ok}</p>}
            {tab === "overview" && <div className="mt-4 flex flex-wrap gap-4">
              <div className="box p-4"><div className="text-3xl font-bold">{members.length}</div><div className="text-sm text-muted-foreground">members</div></div>
              <div className="box p-4"><div className="text-3xl font-bold">{members.filter((m) => m.banned).length}</div><div className="text-sm text-muted-foreground">banned</div></div>
              <div className="box p-4"><div className="text-3xl font-bold">{activeWeek}</div><div className="text-sm text-muted-foreground">active this week</div></div>
              <div className="box p-4"><div className="text-3xl font-bold">{newWeek}</div><div className="text-sm text-muted-foreground">new this week</div></div>
              <div className="box p-4"><div className="text-3xl font-bold">{totalSnips}</div><div className="text-sm text-muted-foreground">snippets</div></div>
            </div>}
            {tab === "members" && <>
            <label className="box mt-4 flex items-center gap-2 px-4 py-2.5">
              <span className="shrink-0">find member:</span>
              <input value={q} onChange={(e) => setQ(e.target.value)} className="min-w-0 flex-1 bg-transparent outline-none" aria-label="find member" />
            </label>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <span>sort by:</span>
              {(["joined", "login", "snippets"] as const).map((k) => (
                <button key={k} className={sort === k ? "btn-box" : "btn-ghost"} onClick={() => setSort(k)}>{k}</button>
              ))}
              <button className="btn-ghost ml-auto" onClick={exportCsv}>download member list</button>
            </div>
            <div className="box mt-6 overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border text-left">
                  <th className="p-3">email</th><th className="p-3">joined</th><th className="p-3">last login</th><th className="p-3">via</th><th className="p-3">snippets</th><th className="p-3"></th>
                </tr></thead>
                <tbody>
                  {shown.map((m) => (<Fragment key={m.id}>
                    <tr className="border-b border-border last:border-0">
                      <td className="p-3">{m.email}{m.banned && <span className="ml-2 text-xs text-destructive">{m.bannedUntil && new Date(m.bannedUntil).getFullYear() < 2100 ? `timeout until ${fmt(m.bannedUntil)}` : "banned"}</span>}</td>
                      <td className="p-3 text-muted-foreground">{fmt(m.createdAt)}</td>
                      <td className="p-3 text-muted-foreground">{fmt(m.lastSignIn)}</td>
                      <td className="p-3 text-muted-foreground">{m.provider}</td>
                      <td className="p-3"><button className="underline" onClick={() => inspect(m)}>{m.snippets}</button></td>
                      <td className="p-3 text-right whitespace-nowrap">
                        {m.snippets > 0 && <button className="btn-ghost" onClick={() => nuke(m)}>wipe code</button>}
                        {m.id !== user?.id && !m.banned && (<>
                          <button className="btn-ghost" onClick={() => timeout(m, 24, "1 day")}>1d</button>
                          <button className="btn-ghost" onClick={() => timeout(m, 168, "7 days")}>7d</button>
                        </>)}
                        {m.id !== user?.id && (
                          <button className="btn-ghost" onClick={() => toggle(m)}>{m.banned ? "unban" : "ban"}</button>
                        )}
                        {m.id !== user?.id && <button className="btn-ghost" onClick={() => kick(m)}>sign out</button>}
                        <button className="btn-ghost" onClick={() => reset(m)}>reset pw</button>
                        {m.id !== user?.id && <button className="btn-ghost text-destructive" onClick={() => erase(m)}>erase</button>}
                      </td>
                    </tr>
                    {open === m.id && (
                      <tr className="border-b border-border bg-muted"><td colSpan={6} className="p-3">
                        {snips.length === 0 ? <span className="text-muted-foreground">no snippets</span> : (
                          <ul className="space-y-1">{snips.map((s) => (
                            <li key={s.id} className="flex items-center justify-between gap-3">
                              <Link to="/snippet/$id" params={{ id: s.id }} className="underline">{s.title}</Link>
                              <span className="flex items-center gap-2 text-xs text-muted-foreground">{s.category}
                                <button className="btn-ghost" onClick={() => zap(m, s.id)}>delete</button></span>
                            </li>))}</ul>)}
                      </td></tr>
                    )}
                  </Fragment>))}
                </tbody>
              </table>
            </div>
            </>}
            {tab === "code" && <div className="mt-4">
              {allOpen && (
                <div className="box mt-3 p-4">
                  <label className="box mb-3 flex items-center gap-2 px-4 py-2.5">
                    <span className="shrink-0">find code:</span>
                    <input value={sq} onChange={(e) => setSq(e.target.value)} className="min-w-0 flex-1 bg-transparent outline-none" aria-label="find code" />
                  </label>
                  <ul className="space-y-1 text-sm">
                    {filteredSnips.map((s) => (
                      <li key={s.id} className="flex items-center justify-between gap-3">
                        <Link to="/snippet/$id" params={{ id: s.id }} className="underline">{s.title}</Link>
                        <span className="flex items-center gap-2 text-xs text-muted-foreground">
                          {s.category} · {s.email}
                          <button className="btn-ghost" onClick={() => zapAll(s)}>delete</button>
                        </span>
                      </li>
                    ))}
                    {filteredSnips.length === 0 && <li className="text-muted-foreground">no snippets</li>}
                  </ul>
                </div>
              )}
            </div>}
          </>
        )}
      </main>
    </div>
  );
}
