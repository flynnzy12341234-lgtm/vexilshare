import { useLang } from "@/lib/useLang";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, useUser, type Category } from "@/lib/auth";
import { takeBobDraft } from "@/lib/bob-draft";
import type { MessageKey } from "@/lib/i18n";
import { Header } from "@/components/Header";

export const Route = createFileRoute("/new")({
  validateSearch: (search: Record<string, unknown>): { bob?: boolean } =>
    search["bob"] === true || search["bob"] === "true" ? { bob: true } : {},
  head: () => ({
    meta: [
      { title: "Share code — vexil" },
      { name: "description", content: "Post a new code snippet to vexil." },
      { property: "og:title", content: "Share code — vexil" },
      { property: "og:description", content: "Post a new code snippet to vexil." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NewPage,
});

function NewPage() {
  const { t } = useLang();
  const { user, ready } = useUser();
  const navigate = useNavigate();
  const { bob } = Route.useSearch();
  const [f, setF] = useState({ title: "", description: "", language: "javascript", category: "websites" as Category, code: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!bob || !user) return;
    try {
      const draft = takeBobDraft(window.sessionStorage);
      if (draft) setF(draft);
    } catch {
      setErr(t("new.draftError"));
    }
  }, [bob, user]);

  if (ready && !user)
    return (
      <div className="min-h-screen"><Header />
        <p className="mt-20 text-center">{t("new.pleaseSignIn")} <Link to="/auth" className="underline">{t("new.signInLink")}</Link> {t("new.signInToShare")}</p>
      </div>
    );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    const author = (user.user_metadata?.["name"] as string) || (user.user_metadata?.["full_name"] as string) || user.email?.split("@")[0] || "member";
    const { data, error } = await supabase.from("snippets").insert({ ...f, user_id: user.id, author_name: author }).select("id").single();
    setBusy(false);
    if (error) return setErr(error.message);
    navigate({ to: "/snippet/$id", params: { id: data.id } });
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-3xl px-6 pb-20">
        <Link to="/" aria-label={t("new.exit")} className="mt-4 inline-flex h-10 w-10 items-center justify-center border border-foreground text-xl hover:bg-foreground hover:text-background">←</Link>
        <h1 className="logo mt-2 text-[3.5rem]">{t("new.title")}</h1>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <input required placeholder={t("new.titlePh")} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className="field" />
          <input placeholder={t("new.descPh")} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className="field" />
          <div className="grid grid-cols-2 gap-4">
            <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as Category })} className="field">
              {CATEGORIES.map((c) => <option key={c} value={c}>{t(`cat.${c}` as MessageKey)}</option>)}
            </select>
            <input placeholder={t("new.languagePh")} value={f.language} onChange={(e) => setF({ ...f, language: e.target.value })} className="field" />
          </div>
          <textarea required rows={16} placeholder={t("new.codePh")} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} className="field font-mono text-sm" />
          {err && <p className="text-sm text-destructive">{err}</p>}
          <button disabled={busy} className="btn-box">{busy ? t("new.posting") : t("new.publish")}</button>
        </form>
      </main>
    </div>
  );
}
