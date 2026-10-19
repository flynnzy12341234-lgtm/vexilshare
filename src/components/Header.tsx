import { Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";

export function Header() {
  const { user } = useUser();
  const navigate = useNavigate();
  return (
    <nav className="mx-auto flex max-w-5xl items-center justify-end gap-3 px-6 pt-6 text-sm">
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
        </>
      ) : (
        <Link to="/auth" className="btn-box">sign in</Link>
      )}
    </nav>
  );
}
