import { useLang } from "@/lib/useLang";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Fragment, useCallback, useEffect, useState } from "react";
import { deleteAnySnippet, deleteMember, deleteSnippets, forceSignOut, getIsAdmin, listAllSnippets, listMemberSnippets, listMembers, resetMemberPassword, setBanned, type AllSnippet, type Member } from "@/lib/admin.functions";
import { useUser } from "@/lib/auth";
import type { MessageKey } from "@/lib/i18n";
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


function AdminPage() {
  const { t } = useLang();
  const fmt = (d: string | null) => (d ? new Date(d).toLocaleString() : t("admin.never"));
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
    if (!confirm(t("admin.confirmTimeout", { email: m.email, label }))) return;
    await act(() => ban({ data: { userId: m.id, banned: true, hours } }));
  }
  async function nuke(m: Member) {
    if (!confirm(t("admin.confirmWipe", { count: String(m.snippets), email: m.email }))) return;
    await act(() => removeSnips({ data: { userId: m.id } }));
    if (open === m.id) setSnips([]);
  }
  async function zap(m: Member, id: string) {
    if (!confirm(t("admin.confirmDeleteSnippet"))) return;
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
    if (!confirm(t("admin.confirmKick", { email: m.email }))) return;
    await act(() => kickOut({ data: { userId: m.id } }));
  }
  async function reset(m: Member) {
    if (!confirm(t("admin.confirmReset", { email: m.email }))) return;
    setOk("");
    try {
      await resetPw({ data: { userId: m.id } });
      setOk(t("admin.resetSent", { email: m.email }));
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
    if (!confirm(t("admin.confirmZap", { title: s.title, email: s.email }))) return;
    await act(() => zapAny({ data: { snippetId: s.id } }));
    setAllSnips((x) => x.filter((y) => y.id !== s.id));
  }
  const filteredSnips = allSnips.filter((s) => (s.title + s.email + s.category).toLowerCase().includes(sq.toLowerCase()));
  const [sort, setSort] = useState<"joined" | "login" | "snippets">("joined");
  async function erase(m: Member) {
    if (prompt(t("admin.confirmErase", { email: m.email })) !== "DELETE") return;
    await act(() => removeMember({ data: { userId: m.id } }));
  }
  function exportCsv() {
    const rows = [["email", "joined", "last login", "via", "snippets", "banned"], ...members.map((m) => [m.email, m.createdAt, m.lastSignIn ?? "", m.provider, String(m.snippets), String(m.banned)])];
    const csv = rows.map((r) => r.map((c) => `"${(/^[=+\-@\t\r]/.test(c) ? "'" + c : c).replace(/"/g, '""')}"`).join(",")).join("\n");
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
    if (!m.banned && !confirm(t("admin.confirmBan", { email: m.email }))) return;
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
        <h1 className="text-2xl font-semibold">{t("admin.title")}</h1>
        {state === "loading" && <p className="mt-4 text-muted-foreground">{t("common.loading")}</p>}
        {state === "denied" && (
          <p className="mt-4 text-muted-foreground">{t("admin.ownerOnly")} <Link to="/" className="underline">{t("admin.goHome")}</Link></p>
        )}
        {state === "ok" && (
          <>
            <div role="tablist" className="mt-4 flex flex-wrap gap-2 border-b border-border pb-3 text-sm">
              {(["overview", "members", "code"] as const).map((tb) => (
                <button key={tb} role="tab" aria-selected={tab === tb} className={tab === tb ? "btn-box" : "btn-ghost"}
                  onClick={() => { setTab(tb); if (tb === "code" && !allOpen) toggleAll(); }}>{t(`admin.tab.${tb}` as MessageKey)}</button>
              ))}
            </div>
            {msg && <p className="mt-3 text-sm text-destructive">{msg}</p>}
            {ok && <p className="mt-3 text-sm">{ok}</p>}
            {tab === "overview" && <div className="mt-4 flex flex-wrap gap-4">
              <div className="box p-4"><div className="text-3xl font-bold">{members.length}</div><div className="text-sm text-muted-foreground">{t("admin.members")}</div></div>
              <div className="box p-4"><div className="text-3xl font-bold">{members.filter((m) => m.banned).length}</div><div className="text-sm text-muted-foreground">{t("admin.banned")}</div></div>
              <div className="box p-4"><div className="text-3xl font-bold">{activeWeek}</div><div className="text-sm text-muted-foreground">{t("admin.activeWeek")}</div></div>
              <div className="box p-4"><div className="text-3xl font-bold">{newWeek}</div><div className="text-sm text-muted-foreground">{t("admin.newWeek")}</div></div>
              <div className="box p-4"><div className="text-3xl font-bold">{totalSnips}</div><div className="text-sm text-muted-foreground">{t("admin.snippets")}</div></div>
            </div>}
            {tab === "members" && <>
            <label className="box mt-4 flex items-center gap-2 px-4 py-2.5">
              <span className="shrink-0">{t("admin.findMember")}</span>
              <input value={q} onChange={(e) => setQ(e.target.value)} className="min-w-0 flex-1 bg-transparent outline-none" aria-label={t("admin.findMember")} />
            </label>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <span>{t("admin.sortBy")}</span>
              {(["joined", "login", "snippets"] as const).map((k) => (
                <button key={k} className={sort === k ? "btn-box" : "btn-ghost"} onClick={() => setSort(k)}>{t(`admin.sort.${k}` as MessageKey)}</button>
              ))}
              <button className="btn-ghost ml-auto" onClick={exportCsv}>{t("admin.downloadList")}</button>
            </div>
            <div className="box mt-6 overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border text-left">
                  <th className="p-3">{t("admin.email")}</th><th className="p-3">{t("admin.joined")}</th><th className="p-3">{t("admin.lastLogin")}</th><th className="p-3">{t("admin.via")}</th><th className="p-3">{t("admin.snippets")}</th><th className="p-3"></th>
                </tr></thead>
                <tbody>
                  {shown.map((m) => (<Fragment key={m.id}>
                    <tr className="border-b border-border last:border-0">
                      <td className="p-3">{m.email}{m.banned && <span className="ml-2 text-xs text-destructive">{m.bannedUntil && new Date(m.bannedUntil).getFullYear() < 2100 ? t("admin.timeoutUntil", { date: fmt(m.bannedUntil) }) : t("admin.banned")}</span>}</td>
                      <td className="p-3 text-muted-foreground">{fmt(m.createdAt)}</td>
                      <td className="p-3 text-muted-foreground">{fmt(m.lastSignIn)}</td>
                      <td className="p-3 text-muted-foreground">{m.provider}</td>
                      <td className="p-3"><button className="underline" onClick={() => inspect(m)}>{m.snippets}</button></td>
                      <td className="p-3 text-right whitespace-nowrap">
                        {m.snippets > 0 && <button className="btn-ghost" onClick={() => nuke(m)}>{t("admin.wipeCode")}</button>}
                        {m.id !== user?.id && !m.banned && (<>
                          <button className="btn-ghost" onClick={() => timeout(m, 24, t("admin.1day"))}>1d</button>
                          <button className="btn-ghost" onClick={() => timeout(m, 168, t("admin.7days"))}>7d</button>
                        </>)}
                        {m.id !== user?.id && (
                          <button className="btn-ghost" onClick={() => toggle(m)}>{m.banned ? t("admin.unban") : t("admin.ban")}</button>
                        )}
                        {m.id !== user?.id && <button className="btn-ghost" onClick={() => kick(m)}>{t("admin.signOut")}</button>}
                        <button className="btn-ghost" onClick={() => reset(m)}>{t("admin.resetPw")}</button>
                        {m.id !== user?.id && <button className="btn-ghost text-destructive" onClick={() => erase(m)}>{t("admin.erase")}</button>}
                      </td>
                    </tr>
                    {open === m.id && (
                      <tr className="border-b border-border bg-muted"><td colSpan={6} className="p-3">
                        {snips.length === 0 ? <span className="text-muted-foreground">{t("admin.noSnippets")}</span> : (
                          <ul className="space-y-1">{snips.map((s) => (
                            <li key={s.id} className="flex items-center justify-between gap-3">
                              <Link to="/snippet/$id" params={{ id: s.id }} className="underline">{s.title}</Link>
                              <span className="flex items-center gap-2 text-xs text-muted-foreground">{s.category}
                                <button className="btn-ghost" onClick={() => zap(m, s.id)}>{t("admin.delete")}</button></span>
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
                    <span className="shrink-0">{t("admin.findCode")}</span>
                    <input value={sq} onChange={(e) => setSq(e.target.value)} className="min-w-0 flex-1 bg-transparent outline-none" aria-label={t("admin.findCode")} />
                  </label>
                  <ul className="space-y-1 text-sm">
                    {filteredSnips.map((s) => (
                      <li key={s.id} className="flex items-center justify-between gap-3">
                        <Link to="/snippet/$id" params={{ id: s.id }} className="underline">{s.title}</Link>
                        <span className="flex items-center gap-2 text-xs text-muted-foreground">
                          {s.category} · {s.email}
                          <button className="btn-ghost" onClick={() => zapAll(s)}>{t("admin.delete")}</button>
                        </span>
                      </li>
                    ))}
                    {filteredSnips.length === 0 && <li className="text-muted-foreground">{t("admin.noSnippets")}</li>}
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
