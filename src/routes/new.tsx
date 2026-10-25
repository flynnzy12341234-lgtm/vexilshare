import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, useUser, type Category } from "@/lib/auth";
import { generateCode } from "@/lib/ai-code.functions";
import { Header } from "@/components/Header";

export const Route = createFileRoute("/new")({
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
  const { user, ready } = useUser();
  const navigate = useNavigate();
  const generate = useServerFn(generateCode);
  const [f, setF] = useState({ title: "", description: "", language: "javascript", category: "websites" as Category, code: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiErr, setAiErr] = useState("");
  const [aiBusy, setAiBusy] = useState(false);

  if (ready && !user)
    return (
      <div className="min-h-screen"><Header />
        <p className="mt-20 text-center">Please <Link to="/auth" className="underline">sign in</Link> to share code.</p>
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

  async function generateWithAi(e: React.FormEvent) {
    e.preventDefault();
    if (aiBusy) return;
    setAiBusy(true);
    setAiErr("");
    try {
      const result = await generate({ data: { prompt: aiPrompt, category: f.category } });
      setF({ title: result.title, description: result.description, language: result.language, category: result.category, code: result.code });
    } catch (cause) {
      setAiErr(cause instanceof Error ? cause.message : "Generation failed. Please try again.");
    } finally {
      setAiBusy(false);
    }
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-3xl px-6 pb-20">
        <Link to="/" aria-label="Exit" className="mt-4 inline-flex h-10 w-10 items-center justify-center border border-foreground text-xl hover:bg-foreground hover:text-background">←</Link>
        <h1 className="logo mt-2 text-[3.5rem]">share code</h1>

        <form onSubmit={generateWithAi} className="box mt-6 space-y-3 p-4">
          <label className="block space-y-2 text-sm">
            <span className="font-semibold">describe it, ai builds it</span>
            <textarea
              rows={3}
              placeholder="e.g. a snake game with arrow keys and a score counter…"
              value={aiPrompt}
              maxLength={2000}
              disabled={aiBusy}
              onChange={(e) => setAiPrompt(e.target.value)}
              className="field"
            />
          </label>
          <p className="text-xs text-muted-foreground">ai writes one self-contained html file, so it always runs in the test code player.</p>
          {aiErr && <p role="alert" className="text-sm text-destructive">{aiErr}</p>}
          <button disabled={aiBusy || aiPrompt.trim().length < 3} className="btn-box inline-flex items-center gap-2">
            <Sparkles className="h-4 w-4" />{aiBusy ? "generating…" : "generate with ai"}
          </button>
        </form>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <input required placeholder="title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className="field" />
          <input placeholder="short description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className="field" />
          <div className="grid grid-cols-2 gap-4">
            <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as Category })} className="field">
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <input placeholder="language" value={f.language} onChange={(e) => setF({ ...f, language: e.target.value })} className="field" />
          </div>
          <textarea required rows={16} placeholder="paste your code…" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} className="field font-mono text-sm" />
          {err && <p className="text-sm text-destructive">{err}</p>}
          <button disabled={busy} className="btn-box">{busy ? "posting…" : "publish"}</button>
        </form>
      </main>
    </div>
  );
}
