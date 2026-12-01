import { useLang } from "@/lib/useLang";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, useUser, type Category } from "@/lib/auth";
import type { MessageKey } from "@/lib/i18n";
import { Header } from "@/components/Header";
import markAsset from "@/assets/vexil-mark.png.asset.json";
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/snippet/$id")({
  head: () => ({
    meta: [
      { title: "Code snippet — vexil" },
      { name: "description", content: "View and copy shared code on vexil." },
      { property: "og:title", content: "Code snippet — vexil" },
      { property: "og:description", content: "View and copy shared code on vexil." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SnippetPage,
});

function SnippetPage() {
  const { t } = useLang();
  const { id } = Route.useParams();
  const { user } = useUser();
  const navigate = useNavigate();
  const [s, setS] = useState<Tables<"snippets"> | null | undefined>(undefined);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    supabase.from("snippets").select("*").eq("id", id).maybeSingle().then(({ data }) => setS(data));
  }, [id]);

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-4xl px-6 pb-20">
        <img src={markAsset.url} alt="" aria-hidden className="brand-mark mt-4 h-10 w-auto" />
        <Link to="/" className="logo text-[3rem]">vexil</Link>
        {s === undefined && <p className="mt-8">{t("common.loading")}</p>}
        {s === null && <p className="mt-8">{t("common.notExist")}</p>}
        {s && (
          <div className="mt-6">
            <span className="text-sm text-muted-foreground">{CATEGORIES.includes(s.category as Category) ? t(`cat.${s.category}` as MessageKey) : s.category} · {s.language} · {t("home.by")} {s.author_name}</span>
            <h1 className="mt-1 text-3xl font-bold">{s.title}</h1>
            {s.description && <p className="mt-2 text-muted-foreground">{s.description}</p>}
            <div className="mt-4 flex gap-3">
              <button className="btn-box" onClick={() => { navigator.clipboard.writeText(s.code); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
                {copied ? t("snippet.copied") : t("snippet.copyCode")}
              </button>
              <Link to="/run/$id" params={{ id: s.id }} className="btn-ghost">{t("snippet.testCode")}</Link>
              <button className="btn-ghost" onClick={() => navigator.clipboard.writeText(window.location.href)}>{t("snippet.copyLink")}</button>
              {user?.id === s.user_id && (
                <button className="btn-ghost" onClick={async () => { await supabase.from("snippets").delete().eq("id", s.id); navigate({ to: "/" }); }}>{t("snippet.delete")}</button>
              )}
            </div>
            <pre className="box mt-6 overflow-auto bg-muted p-5 font-mono text-sm">{s.code}</pre>
          </div>
        )}
      </main>
    </div>
  );
}
