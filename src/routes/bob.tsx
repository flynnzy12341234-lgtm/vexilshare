import { useLang } from "@/lib/useLang";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Diamond, Loader2 } from "lucide-react";
import type { MessageKey } from "@/lib/i18n";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { CATEGORIES, useUser, type Category } from "@/lib/auth";
import { generateCode } from "@/lib/ai-code.functions";
import { saveBobDraft } from "@/lib/bob-draft";

const STEPS = ["bob.step1", "bob.step2", "bob.step3", "bob.step4"] as const satisfies readonly MessageKey[];
const STEP_MS = [1500, 2500, 4000];

function BobProgress() {
  const { t } = useLang();
  const [step, setStep] = useState(0);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (step >= STEPS.length - 1) return;
    const id = window.setTimeout(() => setStep((s) => s + 1), STEP_MS[step]);
    return () => window.clearTimeout(id);
  }, [step]);
  useEffect(() => {
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div role="status" aria-live="polite" className="border border-foreground p-4 animate-in fade-in">
      <div className="mb-3 h-1 w-full overflow-hidden bg-muted">
        <div className="h-full bg-foreground transition-all duration-700 ease-out"
          style={{ width: `${Math.min(95, ((step + 1) / STEPS.length) * 85 + seconds)}%` }} />
      </div>
      <ol className="space-y-2 text-sm">
        {STEPS.map((key, i) => (
          <li key={key} className={`flex items-center gap-2 transition-opacity duration-500 ${i > step ? "opacity-30" : "opacity-100"}`}>
            {i < step ? <Check className="h-4 w-4 shrink-0" /> : i === step
              ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              : <span className="h-4 w-4 shrink-0" />}
            <span>{t(key)}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-muted-foreground tabular-nums">{seconds}s</p>
    </div>
  );
}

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
  const { t } = useLang();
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
      setError(cause instanceof Error ? cause.message : t("bob.fail"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-3xl px-6 pb-20">
        <Button asChild variant="outline" size="icon" className="mt-4 border-foreground rounded-none">
          <Link to="/" aria-label={t("bob.exit")}><ArrowLeft /></Link>
        </Button>
        <h1 className="mt-6 flex items-center gap-4 font-display text-6xl font-black">
          <Diamond className="h-10 w-10" aria-hidden="true" />bob
        </h1>
        {!ready ? <p className="mt-8 text-muted-foreground">{t("common.loading")}</p> : !user ? (
          <p className="mt-8">{t("common.pleaseSignIn")} <Link to="/auth" className="underline">{t("common.signInLink")}</Link> {t("bob.signInToUse")}</p>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-5" aria-busy={busy}>
            <label className="block space-y-2 text-sm">
              <span>{t("bob.prompt")}</span>
              <textarea className="field min-h-48" rows={6} value={prompt} maxLength={2000}
                placeholder={t("bob.promptPh")} disabled={busy}
                onChange={(e) => setPrompt(e.target.value)} />
            </label>
            <label className="block space-y-2 text-sm">
              <span>{t("bob.category")}</span>
              <select className="field" value={category} disabled={busy}
                onChange={(e) => setCategory(e.target.value as Category)}>
                {CATEGORIES.map((value) => <option key={value} value={value}>{t(`cat.${value}` as MessageKey)}</option>)}
              </select>
            </label>
            {busy && <BobProgress />}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button disabled={busy || prompt.trim().length < 3} className="btn-box h-auto shadow-none">
              <Diamond />{busy ? t("bob.generating") : t("bob.generate")}
            </Button>
          </form>
        )}
      </main>
    </div>
  );
}