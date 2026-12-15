import { createFileRoute, Link } from "@tanstack/react-router";
import { BookCopy, BookMarked, Users, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useLoans } from "@/hooks/use-loans";
import { loanStats } from "@/lib/loans";

const description =
  "BiblioTrack keeps track of library book loans: record a loan, see every borrower, and mark books as returned.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BiblioTrack — Library loan tracking" },
      { name: "description", content: description },
      { property: "og:title", content: "BiblioTrack — Library loan tracking" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function StatCard({
  label,
  value,
  icon: Icon,
  loading,
}: {
  label: string;
  value: number | null;
  icon: LucideIcon;
  loading: boolean;
}) {
  return (
    <div className="rounded-xl border bg-card p-6 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-10 w-16" />
      ) : (
        <p className="mt-2 font-display text-4xl font-semibold" data-testid={`stat-${label}`}>
          {value ?? "—"}
        </p>
      )}
    </div>
  );
}

function Home() {
  const { user, loading: authLoading } = useAuth();
  const loans = useLoans();
  const stats = loans.data ? loanStats(loans.data) : null;
  const loading = authLoading || (!!user && loans.isPending);

  return (
    <div className="space-y-12">
      <section className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-primary">
          Library loan tracking
        </p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight sm:text-5xl">
          Know who has which book, and when it's due back.
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          BiblioTrack is a simple desk tool for librarians. Record a loan in seconds, look up any
          borrower, and mark books as returned when they come back.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/new-loan">Record a new loan</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/users">View users &amp; loans</Link>
          </Button>
        </div>
      </section>

      <section aria-labelledby="overview-heading">
        <h2 id="overview-heading" className="text-2xl font-semibold">
          Overview
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <StatCard label="Total loans" value={stats?.totalLoans ?? null} icon={BookCopy} loading={loading} />
          <StatCard label="Active loans" value={stats?.activeLoans ?? null} icon={BookMarked} loading={loading} />
          <StatCard label="Total borrowers" value={stats?.totalBorrowers ?? null} icon={Users} loading={loading} />
        </div>
        {!authLoading && !user ? (
          <p className="mt-4 rounded-lg border bg-accent/50 px-4 py-3 text-sm text-accent-foreground">
            Sign in to see the library's numbers and manage loans.{" "}
            <Link to="/auth" className="font-semibold underline underline-offset-4">
              Sign in or create an account
            </Link>
          </p>
        ) : null}
        {loans.isError ? (
          <p className="mt-4 text-sm text-destructive" role="alert">
            The numbers couldn't be loaded. Please refresh the page.
          </p>
        ) : null}
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { title: "Record a loan", text: "Enter the borrower, the book and the due date in one short form." },
          { title: "Find a borrower", text: "Search by name or book title and see how many books each person has." },
          { title: "Close the loop", text: "Open a borrower to see every book and mark each one as returned." },
        ].map((item, i) => (
          <div key={item.title} className="rounded-xl border bg-card p-6 shadow-card">
            <p className="font-display text-sm font-semibold text-primary">0{i + 1}</p>
            <h3 className="mt-2 text-lg font-semibold">{item.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{item.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
