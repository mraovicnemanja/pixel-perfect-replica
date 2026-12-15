import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

const description = "Sign in to BiblioTrack or create an account to record and manage library book loans.";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — BiblioTrack" },
      { name: "description", content: description },
      { property: "og:title", content: "Sign in — BiblioTrack" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

const credentials = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255, "Email is too long"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be 72 characters or fewer"),
});

function AuthPage() {
  const { user, loading } = useAuth();

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-center text-3xl font-semibold">Welcome to BiblioTrack</h1>
      <p className="mt-2 text-center text-muted-foreground">Sign in to record and manage loans.</p>

      <div className="mt-8 rounded-xl border bg-card p-6 shadow-card sm:p-8">
        {loading ? (
          <div className="flex justify-center py-10 text-muted-foreground" role="status">
            <Loader2 className="size-6 animate-spin" aria-hidden="true" />
            <span className="sr-only">Loading</span>
          </div>
        ) : user ? (
          <div className="text-center">
            <p className="text-sm text-muted-foreground">You're signed in as</p>
            <p className="mt-1 truncate font-semibold">{user.email}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button asChild>
                <Link to="/new-loan">Record a loan</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/users">Users &amp; loans</Link>
              </Button>
            </div>
          </div>
        ) : (
          <Tabs defaultValue="sign-in">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="sign-in">Sign In</TabsTrigger>
              <TabsTrigger value="sign-up">Sign Up</TabsTrigger>
            </TabsList>
            <TabsContent value="sign-in" className="mt-6">
              <CredentialsForm mode="sign-in" />
            </TabsContent>
            <TabsContent value="sign-up" className="mt-6">
              <CredentialsForm mode="sign-up" />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
}

function CredentialsForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [confirmSent, setConfirmSent] = useState<string | null>(null);
  const signUp = mode === "sign-up";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = credentials.safeParse({ email, password });
    if (!parsed.success) {
      const next: { email?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if ((field === "email" || field === "password") && !next[field]) next[field] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      if (signUp) {
        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) {
          setErrors({ form: error.message });
          return;
        }
        if (data.session) {
          toast.success("Account created. You're signed in.");
          void navigate({ to: "/" });
        } else {
          setConfirmSent(parsed.data.email);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword(parsed.data);
        if (error) {
          setErrors({
            form:
              error.code === "email_not_confirmed"
                ? "Please confirm your email first — check your inbox for the link."
                : "Wrong email or password.",
          });
          return;
        }
        toast.success("Signed in");
        void navigate({ to: "/" });
      }
    } catch {
      setErrors({ form: "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  if (confirmSent) {
    return (
      <div className="text-center" role="status">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-returned text-returned-foreground">
          <MailCheck className="size-5" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-xl font-semibold">Check your email</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          We sent a confirmation link to <span className="font-medium text-foreground">{confirmSent}</span>.
          Open it to finish creating your account, then sign in.
        </p>
      </div>
    );
  }

  const id = (name: string) => `${mode}-${name}`;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {errors.form ? (
        <p className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
          {errors.form}
        </p>
      ) : null}
      <div className="space-y-2">
        <Label htmlFor={id("email")}>Email</Label>
        <Input
          id={id("email")}
          type="email"
          autoComplete="email"
          maxLength={255}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={errors.email ? true : undefined}
        />
        {errors.email ? <p className="text-sm text-destructive">{errors.email}</p> : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor={id("password")}>Password</Label>
        <Input
          id={id("password")}
          type="password"
          autoComplete={signUp ? "new-password" : "current-password"}
          maxLength={72}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={errors.password ? true : undefined}
        />
        {errors.password ? <p className="text-sm text-destructive">{errors.password}</p> : null}
      </div>
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {signUp ? (busy ? "Creating account…" : "Create account") : busy ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
