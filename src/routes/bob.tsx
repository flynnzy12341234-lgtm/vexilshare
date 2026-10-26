import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ArrowLeft, Diamond } from "lucide-react";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { CATEGORIES, useUser, type Category } from "@/lib/auth";
import { generateCode } from "@/lib/ai-code.functions";
import { saveBobDraft } from "@/lib/bob-draft";

export const Route = createFileRoute("/bob")({
  head: () => ({
    meta: [
      { title: "Bob — vexil" },
      { name: "description", content: "Create browser-ready code with Bob on vexil." },
      { property: "og:title", content: "Bob — vexil" },
      { property: "og:description", content: "Create browser-ready code with Bob on vexil." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BobPage,
});

function BobPage() {
  const { user, ready } = useUser();
  const navigate = useNavigate();
  const generate = useServerFn(generateCode);
  const [prompt, setPrompt] = useState("");
  const [category, setCategory] = useState<Category>("websites");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await generate({ data: { prompt, category } });
      saveBobDraft(window.sessionStorage, result);
      await navigate({ to: "/new", search: { bob: true } });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Bob couldn't finish. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-3xl px-6 pb-20">
        <Button asChild variant="outline" size="icon" className="mt-4 border-foreground rounded-none">
          <Link to="/" aria-label="Exit"><ArrowLeft /></Link>
        </Button>
        <h1 className="mt-6 flex items-center gap-4 font-display text-6xl font-black">
          <Diamond className="h-10 w-10" aria-hidden="true" />bob
        </h1>
        {!ready ? <p className="mt-8 text-muted-foreground">loading…</p> : !user ? (
          <p className="mt-8">Please <Link to="/auth" className="underline">sign in</Link> to use Bob.</p>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-5" aria-busy={busy}>
            <label className="block space-y-2 text-sm">
              <span>what should bob build?</span>
              <textarea className="field min-h-48" rows={6} value={prompt} maxLength={2000}
                placeholder="a snake game with a score counter…" disabled={busy}
                onChange={(e) => setPrompt(e.target.value)} />
            </label>
            <label className="block space-y-2 text-sm">
              <span>category</span>
              <select className="field" value={category} disabled={busy}
                onChange={(e) => setCategory(e.target.value as Category)}>
                {CATEGORIES.map((value) => <option key={value}>{value}</option>)}
              </select>
            </label>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button disabled={busy || prompt.trim().length < 3} className="btn-box h-auto shadow-none">
              <Diamond />{busy ? "bob is building…" : "generate with bob"}
            </Button>
          </form>
        )}
      </main>
    </div>
  );
}