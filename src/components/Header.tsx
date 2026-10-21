import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";

function pickAvatar(source: unknown) {
  if (!source || typeof source !== "object") return "";
  const m = source as Record<string, unknown>;
  const v = m["avatar_url"] ?? m["picture"];
  return typeof v === "string" && v.startsWith("http") ? v : "";
}

function avatarUrl(user: User) {
  return (
    pickAvatar(user.user_metadata) ||
    (user.identities ?? []).map((i) => pickAvatar(i.identity_data)).find(Boolean) ||
    ""
  );
}

function initialsOf(user: User) {
  const md = user.user_metadata as Record<string, unknown> | undefined;
  const name = ((md?.["name"] ?? md?.["full_name"]) as string) || "";
  const source = name.trim() || user.email || "";
  const letters = source.replace(/@.*$/, "").match(/[a-z0-9]/gi)?.slice(0, 2).join("") ?? "";
  return letters.toUpperCase() || "?";
}

function ProfileBadge({ user }: { user: User }) {
  const [broken, setBroken] = useState(false);
  const src = avatarUrl(user);
  return (
    <div className="flex min-w-0 shrink-0 flex-col items-center gap-1">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-foreground bg-muted">
        {src && !broken ? (
          <img
            src={src}
            alt={`${user.email} profile picture`}
            referrerPolicy="no-referrer"
            onError={() => setBroken(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-[11px] font-semibold text-foreground">{initialsOf(user)}</span>
        )}
      </span>
      <span className="max-w-24 truncate text-[10px] leading-none text-muted-foreground" title={user.email ?? ""}>
        {user.email}
      </span>
    </div>
  );
}

export function Header() {
  const { user } = useUser();
  const navigate = useNavigate();
  const [dark, setDark] = useState<boolean | null>(null);

  useEffect(() => {
    const saved =
      (localStorage.getItem("vexil-theme") ?? localStorage.getItem("codex-theme")) === "dark";
    document.documentElement.classList.toggle("dark", saved);
    setDark(saved);
  }, []);

  const toggleTheme = () => {
    if (dark === null) return;
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("vexil-theme", next ? "dark" : "light");
    setDark(next);
  };

  return (
    <nav className="mx-auto flex max-w-5xl items-center justify-end gap-3 px-6 pt-6 text-sm">
      <button className="btn-ghost" onClick={toggleTheme}>
        {dark ? "light mode" : "dark mode"}
      </button>
      {user ? (
        <>
          <Link to="/new" className="btn-box">+ share code</Link>
          <button
            className="btn-ghost"
            onClick={async () => {
              await supabase.auth.signOut();
              navigate({ to: "/" });
            }}
          >
            sign out
          </button>
          <ProfileBadge user={user} />
        </>
      ) : (
        <Link to="/auth" className="btn-box">sign in</Link>
      )}
    </nav>
  );
}
