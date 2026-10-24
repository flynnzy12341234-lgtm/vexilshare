import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import type { Tables } from "@/integrations/supabase/types";
import { buildRunDocument, detectRunKind, detectUnsupportedLanguage } from "@/lib/run-code";
import { Button } from "@/components/ui/button";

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
              <p className="box mt-6 p-5">
                {sourceLanguage === "Java" ? (
                  <>This code is Java{ s.language.trim().toLowerCase() !== "java" ? `, although it was shared as ${s.language}` : "" }. Java needs a Java runtime and cannot run in this browser preview. The earlier script error came from trying to run it as JavaScript, not from checking whether your Java code is valid.</>
                ) : (
                  <>{s.language} code can't run in the browser yet. Testing works for websites, JavaScript, HTML and CSS.</>
                )}
              </p>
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
