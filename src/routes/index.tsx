import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, defaultCategory, type Category, useUser } from "@/lib/auth";
import { Header } from "@/components/Header";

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
  const { user, ready } = useUser();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Category | null>(null);
  const [picked, setPicked] = useState(false);
  const [items, setItems] = useState<Snippet[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready || picked) return;
    setCat(defaultCategory(Boolean(user)));
  }, [ready, user, picked]);

  function pickCategory(c: Category) {
    setPicked(true);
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
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-5xl px-6 pb-20">
        <h1 className="logo mt-6 text-center">vexil</h1>
        <label className="box mx-auto mt-6 flex max-w-2xl items-center gap-2 px-4 py-2.5">
          <span className="shrink-0 whitespace-nowrap">search code:</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} className="min-w-0 flex-1 bg-transparent outline-none" aria-label="search code" />
        </label>
        <div className="mt-8 grid grid-cols-3 gap-6 sm:gap-16">
          {CATEGORIES.map((c) => (
            <button key={c} onClick={() => pickCategory(c)} className={`box py-4 transition ${cat === c ? "box-active" : "hover:-translate-y-0.5"}`}>
              {c}
            </button>
          ))}
        </div>
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-3 sm:gap-16">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="box aspect-square animate-pulse" />)
            : items.map((s) => (
                <Link key={s.id} to="/snippet/$id" params={{ id: s.id }} className="box flex aspect-square flex-col overflow-hidden p-4 transition hover:-translate-y-1">
                  <span className="text-xs text-muted-foreground">{s.category} · {s.language}</span>
                  <h2 className="mt-1 font-semibold leading-tight">{s.title}</h2>
                  <pre className="mt-3 flex-1 overflow-hidden rounded-md bg-muted p-2 font-mono text-[11px] leading-snug">{s.code.slice(0, 400)}</pre>
                  <span className="mt-2 text-xs text-muted-foreground">by {s.author_name}</span>
                </Link>
              ))}
        </div>
        {!loading && items.length === 0 && (
          <p className="mt-10 text-center text-muted-foreground">No code yet. <Link to="/new" className="underline">Share the first one.</Link></p>
        )}
      </main>
    </div>
  );
}
