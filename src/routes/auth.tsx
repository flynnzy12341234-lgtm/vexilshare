import { useLang } from "@/lib/useLang";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — vexil" },
      { name: "description", content: "Sign in to vexil with your member name and password." },
      { property: "og:title", content: "Sign in — vexil" },
      { property: "og:description", content: "Join vexil to share your code." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const NAME_RE = /^[a-zA-Z0-9_]{3,24}$/;
const memberEmail = (name: string) => `${name.trim().toLowerCase()}@members.vexil.invalid`;

function AuthPage() {
  const { t } = useLang();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setMsg("");
    const chosen = name.trim();
    if (!NAME_RE.test(chosen)) return setMsg(t("auth.nameRules"));
    if (password.length < 6) return setMsg(t("auth.passwordRules"));
    setBusy(true);
    try {
      if (mode === "up") {
        const { data: taken, error: checkErr } = await supabase.rpc("member_name_taken", { candidate: chosen });
        if (checkErr) return setMsg(t("auth.failed"));
        if (taken) return setMsg(t("auth.nameTaken"));
        const { data, error } = await supabase.auth.signUp({
          email: memberEmail(chosen),
          password,
          options: { data: { username: chosen, name: chosen } },
        });
        if (error?.code === "weak_password") return setMsg(t("auth.weakPassword"));
        if (error) return setMsg(/registered|exists|already/i.test(error.message) ? t("auth.nameTaken") : t("auth.failed"));
        if (!data.session) return setMsg(t("auth.failed"));
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: memberEmail(chosen), password });
        if (error) return setMsg(t("auth.wrong"));
      }
      navigate({ to: "/" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6">
      <Link to="/" className="logo mt-3 text-[4rem]">vexil</Link>
      <form onSubmit={submit} className="box mt-6 w-full max-w-sm space-y-3 p-6">
        <label className="block text-sm">
          {t("auth.name")}
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="username"
            className="mt-1 w-full rounded-md border border-foreground bg-background px-3 py-2" />
        </label>
        <label className="block text-sm">
          {t("auth.password")}
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "up" ? "new-password" : "current-password"}
            className="mt-1 w-full rounded-md border border-foreground bg-background px-3 py-2" />
        </label>
        <button type="submit" disabled={busy} className="btn-box w-full">
          {mode === "up" ? t("auth.createAccount") : t("nav.signIn")}
        </button>
        {msg && <p role="alert" className="text-sm text-muted-foreground">{msg}</p>}
        <button type="button" className="btn-ghost w-full text-sm" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(""); }}>
          {mode === "in" ? t("auth.toSignUp") : t("auth.toSignIn")}
        </button>
      </form>
    </div>
  );
}
