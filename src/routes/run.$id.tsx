import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import type { Tables } from "@/integrations/supabase/types";
import { buildRunDocument, detectRunKind, detectUnsupportedLanguage } from "@/lib/run-code";
import { Button } from "@/components/ui/button";
import { RemoteCodeRunner } from "@/components/RemoteCodeRunner";

export const Route = createFileRoute("/run/$id")({
  head: () => ({
    meta: [
      { title: "Test code — vexil" },
      { name: "description", content: "Run shared code live on vexil." },
      { property: "og:title", content: "Test code — vexil" },
      { property: "og:description", content: "Watch shared code run live on vexil." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RunPage,
});

function RunPage() {
  const { id } = Route.useParams();
  const [s, setS] = useState<Tables<"snippets"> | null | undefined>(undefined);
  const [runKey, setRunKey] = useState(0);

  useEffect(() => {
    supabase.from("snippets").select("*").eq("id", id).maybeSingle().then(({ data }) => setS(data));
  }, [id]);

  const kind = s ? detectRunKind(s.language, s.code) : null;
  const sourceLanguage = s ? detectUnsupportedLanguage(s.code) : null;

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-5xl px-6 pb-20">
        <Link to="/snippet/$id" params={{ id }} className="btn-ghost mt-4" aria-label="back to code">← back</Link>
        {s === undefined && <p className="mt-8">loading…</p>}
        {s === null && <p className="mt-8">This code doesn't exist.</p>}
        {s && (
          <div className="mt-6">
            <span className="text-sm text-muted-foreground">{s.category} · {s.language} · by {s.author_name}</span>
            <h1 className="mt-1 text-3xl font-bold">{s.title}</h1>
            {kind === "unsupported" ? (
              <RemoteCodeRunner key={s.id} code={s.code} language={sourceLanguage ?? s.language} />
            ) : kind ? (
              <>
                <Button className="btn-box mt-4" onClick={() => setRunKey((k) => k + 1)}>run again</Button>
                <iframe
                  key={runKey}
                  title={`${s.title} running`}
                  sandbox="allow-scripts allow-modals allow-pointer-lock"
                  srcDoc={buildRunDocument(kind, s.code)}
                  className="box mt-4 h-[70vh] w-full bg-background"
                />
              </>
            ) : null}
          </div>
        )}
      </main>
    </div>
  );
}
