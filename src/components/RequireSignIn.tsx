import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Loader2, Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

/** Shows its children to signed-in people and a sign-in prompt to everyone else. */
export function RequireSignIn({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center py-24 text-muted-foreground" role="status">
        <Loader2 className="size-6 animate-spin" aria-hidden="true" />
        <span className="sr-only">Loading</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md rounded-xl border bg-card p-8 text-center shadow-card">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <Lock className="size-5" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-xl font-semibold">Sign in required</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You need to sign in to record loans and view borrowers.
        </p>
        <Button asChild className="mt-6">
          <Link to="/auth">Sign in or create an account</Link>
        </Button>
      </div>
    );
  }

  return <>{children}</>;
}
