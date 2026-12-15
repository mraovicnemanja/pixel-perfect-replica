import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, LogOut } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

const linkClass =
  "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground whitespace-nowrap";
const activeClass = "bg-accent text-accent-foreground";

function NavLinks() {
  return (
    <>
      <Link to="/" className={linkClass} activeProps={{ className: activeClass }} activeOptions={{ exact: true }}>
        Home
      </Link>
      <Link to="/new-loan" className={linkClass} activeProps={{ className: activeClass }}>
        New Loan
      </Link>
      <Link to="/users" className={linkClass} activeProps={{ className: activeClass }}>
        Users &amp; Loans
      </Link>
    </>
  );
}

export function Navbar() {
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Couldn't sign you out. Please try again.");
      return;
    }
    queryClient.clear();
    toast.success("You've been signed out.");
    void navigate({ to: "/" });
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BookOpen className="size-5" aria-hidden="true" />
          </span>
          <span className="font-display text-xl font-semibold">BiblioTrack</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          <NavLinks />
        </nav>

        <div className="ml-auto flex min-w-0 items-center gap-3">
          {loading ? null : user ? (
            <>
              <span className="hidden min-w-0 truncate text-sm text-muted-foreground sm:block" title={user.email ?? ""}>
                {user.email}
              </span>
              <Button variant="outline" size="sm" onClick={handleSignOut} className="shrink-0">
                <LogOut aria-hidden="true" />
                Sign Out
              </Button>
            </>
          ) : (
            <Button asChild size="sm">
              <Link to="/auth">Sign In</Link>
            </Button>
          )}
        </div>
      </div>

      <nav
        className="flex items-center gap-1 overflow-x-auto border-t px-3 py-2 md:hidden"
        aria-label="Main mobile"
      >
        <NavLinks />
      </nav>
      {user ? (
        <p className="truncate border-t px-4 py-1.5 text-xs text-muted-foreground sm:hidden">
          Signed in as {user.email}
        </p>
      ) : null}
    </header>
  );
}
