import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — vexil" },
      { name: "description", content: "Sign in or join vexil to share your code." },
      { property: "og:title", content: "Sign in — vexil" },
      { property: "og:description", content: "Join vexil to share your code." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    if (mode === "up") {
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { emailRedirectTo: window.location.origin, data: { name } },
      });
      if (error) return setMsg(error.message);
      if (!data.session) return setMsg("Check your email to confirm your account.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return setMsg(error.message);
    }
    navigate({ to: "/" });
  }

  async function google() {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (r.error) return setMsg(String(r.error.message ?? r.error));
    if (r.redirected) return;
    navigate({ to: "/" });
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6">
      <Link to="/" className="logo text-[4rem]">vexil</Link>
      <form onSubmit={submit} className="box mt-6 w-full max-w-sm space-y-3 p-6">
        {mode === "up" && <input required placeholder="username" value={name} onChange={(e) => setName(e.target.value)} className="field" />}
        <input required type="email" placeholder="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
        <input required type="password" minLength={6} placeholder="password" value={password} onChange={(e) => setPassword(e.target.value)} className="field" />
        <button className="btn-box w-full">{mode === "in" ? "sign in" : "create account"}</button>
        <button type="button" onClick={google} className="btn-ghost w-full">continue with Google</button>
        {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
        <button type="button" onClick={() => setMode(mode === "in" ? "up" : "in")} className="w-full text-sm underline">
          {mode === "in" ? "new here? create an account" : "have an account? sign in"}
        </button>
      </form>
    </div>
  );
}
