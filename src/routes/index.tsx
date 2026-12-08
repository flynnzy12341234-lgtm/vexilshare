import { useLang } from "@/lib/useLang";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, DEFAULT_CATEGORY, type Category } from "@/lib/auth";
import type { MessageKey } from "@/lib/i18n";
import { Header } from "@/components/Header";
import { CodeBlock } from "@/components/CodeBlock";
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";
import rings from "@/assets/vexil_rings.png.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "vexil — create and share code" },
      { name: "description", content: "A community where members create and share websites, games and tools code." },
      { property: "og:title", content: "vexil — create and share code" },
      { property: "og:description", content: "Browse and share code for websites, games and tools." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Snippet = { id: string; title: string; description: string; category: string; language: string; author_name: string; code: string };

function Index() {
  const { t } = useLang();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Category | null>(DEFAULT_CATEGORY);
  const [items, setItems] = useState<Snippet[]>([]);
  const [loading, setLoading] = useState(true);

  function pickCategory(c: Category) {
    setCat(cat === c ? null : c);
  }

  useEffect(() => {
    const t = setTimeout(async () => {
      let query = supabase.from("snippets").select("id,title,description,category,language,author_name,code").order("created_at", { ascending: false }).limit(60);
      if (cat) query = query.eq("category", cat);
      const s = q.trim().replace(/[,%()]/g, "");
      if (s) query = query.or(`title.ilike.%${s}%,description.ilike.%${s}%,code.ilike.%${s}%`);
      const { data } = await query;
      setItems(data ?? []);
      setLoading(false);
    }, 200);
    return () => clearTimeout(t);
  }, [q, cat]);

  return (
    <div className="home-page min-h-screen">
      <Header />
      <main className="mx-auto max-w-5xl px-6 pb-20">
        <div className="hero-wrap mt-6 py-6">
        <img src={rings.url} alt="" aria-hidden className="hero-rings" width={1184} height={846} />
        <h1 className="logo text-center" aria-label="vexil">
          {"vexil".split("").map((ch, i) => (
            <span key={i} aria-hidden className="anim-letter inline-block" style={{ animationDelay: `${i * 70}ms` }}>
              {ch}
            </span>
          ))}
        </h1>
        </div>
        <p className="anim-rise mt-1 text-center text-xs uppercase text-muted-foreground sm:text-sm" style={{ animationDelay: "420ms" }}>{t("home.slogan")}</p>
        <label className="box search-neon anim-rise mx-auto mt-6 flex max-w-2xl items-center gap-2 px-4 py-2.5" style={{ animationDelay: "500ms" }}>
          <span className="shrink-0 whitespace-nowrap">{t("home.searchCode")}</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} className="min-w-0 flex-1 bg-transparent outline-none" aria-label={t("home.searchCode")} />
        </label>
        <div className="mt-8 grid grid-cols-3 gap-3 sm:gap-5">
          {CATEGORIES.map((c, i) => (
            <Button variant="outline" key={c} onClick={() => pickCategory(c)} aria-pressed={cat === c} className={`box anim-rise h-12 transition ${cat === c ? "box-active" : "hover:-translate-y-0.5"}`} style={{ animationDelay: `${580 + i * 90}ms` }}>
              {t(`cat.${c}` as MessageKey)}
            </Button>
          ))}
        </div>
        <div key={cat ?? "all"} className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="box anim-rise aspect-square animate-pulse" style={{ animationDelay: `${i * 60}ms` }} />)
            : items.map((s, i) => (
                <Link key={s.id} to="/snippet/$id" params={{ id: s.id }} className="box card-lift anim-card flex aspect-square flex-col overflow-hidden p-4 hover:-translate-y-1" style={{ animationDelay: `${Math.min(i, 11) * 45}ms` }}>
                  <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground"><span className="min-w-0 truncate">{CATEGORIES.includes(s.category as Category) ? t(`cat.${s.category}` as MessageKey) : s.category} · {s.language}</span>{["html","javascript","css"].includes(s.language.toLowerCase()) && <span className="play-pill inline-flex shrink-0 items-center gap-1"><Play aria-hidden="true" className="size-3 fill-current" />PLAY</span>}</span>
                  <h2 className="mt-1 font-semibold leading-tight">{s.title}</h2>
                  <CodeBlock code={s.code.slice(0, 400)} language={s.language} className="mt-3 flex-1 overflow-hidden rounded-md bg-muted p-2 font-mono text-[11px] leading-snug" />
                  <span className="mt-2 text-xs text-muted-foreground">{t("home.by")} {s.author_name}</span>
                </Link>
              ))}
        </div>
        {!loading && items.length === 0 && (
          <p className="anim-rise mt-10 text-center text-muted-foreground">{t("home.noCodeYet")} <Link to="/new" className="underline">{t("home.shareFirst")}</Link></p>
        )}
      </main>
    </div>
  );
}
