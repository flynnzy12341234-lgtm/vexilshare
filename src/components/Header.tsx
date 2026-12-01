import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Diamond } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useTheme } from "@/lib/useTheme";
import markAsset from "@/assets/vexil-mark.png.asset.json";
import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useLang } from "@/lib/useLang";
import { getIsAdmin } from "@/lib/admin.functions";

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
  const { t } = useLang();
  const [broken, setBroken] = useState(false);
  const src = avatarUrl(user);
  return (
    <div className="flex min-w-0 shrink-0 flex-col items-center gap-1">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-foreground bg-muted">
        {src && !broken ? (
          <img
            src={src}
            alt={`${user.email} ${t("nav.profilePic")}`}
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
  const { dark, toggleTheme } = useTheme();
  const { lang, setLang, t } = useLang();
  const langSwitch = (
    <button className="btn-ghost font-semibold" aria-label={t("nav.language")} title={t("nav.language")}
      onClick={() => setLang(lang === "en" ? "es" : "en")}>{lang === "en" ? "ES" : "EN"}</button>
  );
  const checkAdmin = useServerFn(getIsAdmin);
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    if (!user) return setAdmin(false);
    checkAdmin().then((r) => setAdmin(r.admin)).catch(() => setAdmin(false));
  }, [user, checkAdmin]);

  return (
    <nav className="mx-auto flex max-w-5xl items-center justify-end gap-3 px-6 pt-6 text-sm">
      <Link to="/" aria-label="vexil" className="mr-auto shrink-0">
        <img src={markAsset.url} alt="" aria-hidden className="brand-mark h-8 w-auto sm:h-9" />
      </Link>
      {user ? (
        <>
          {langSwitch}
          <Link to="/new" className="btn-box">{t("nav.shareCode")}</Link>
          <Button asChild variant="ghost" size="icon" className="rounded-full text-foreground">
            <Link to="/bob" aria-label={t("nav.openBob")} title="Bob"><Diamond aria-hidden="true" /></Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger className="rounded-full outline-none" aria-label={t("nav.accountMenu")}>
              <ProfileBadge user={user} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{user.email}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={toggleTheme}>{dark ? t("nav.lightMode") : t("nav.darkMode")}</DropdownMenuItem>
              {admin && <DropdownMenuItem asChild><Link to="/admin">{t("nav.admin")}</Link></DropdownMenuItem>}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={async () => {
                  await supabase.auth.signOut();
                  navigate({ to: "/" });
                }}
              >
                {t("nav.signOut")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      ) : (
        <>
          {langSwitch}
          <button className="btn-ghost" onClick={toggleTheme}>{dark ? t("nav.lightMode") : t("nav.darkMode")}</button>
          <Link to="/auth" className="btn-box">{t("nav.signIn")}</Link>
        </>
      )}
    </nav>
  );
}
