import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { Loader2, Search } from "lucide-react";
import { toast } from "sonner";

import { RequireSignIn } from "@/components/RequireSignIn";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useLoans } from "@/hooks/use-loans";
import { groupBorrowers, searchBorrowers, type Borrower, type Loan } from "@/lib/loans";
import { loansQueryKey, setLoanStatus } from "@/lib/loans-api";

const description =
  "Browse every borrower in BiblioTrack, search by name or book title, and open a borrower to see their loans.";

function text(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
}

export const Route = createFileRoute("/users")({
  validateSearch: (search: Record<string, unknown>): { q?: string; borrower?: string } => {
    const q = text(search["q"]);
    const borrower = text(search["borrower"]);
    return { ...(q ? { q } : {}), ...(borrower ? { borrower } : {}) };
  },
  head: () => ({
    meta: [
      { title: "Users & Loans — BiblioTrack" },
      { name: "description", content: description },
      { property: "og:title", content: "Users & Loans — BiblioTrack" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: UsersPage,
});

function UsersPage() {
  return (
    <div>
      <h1 className="text-3xl font-semibold">Users &amp; Loans</h1>
      <p className="mt-2 text-muted-foreground">
        Everyone who has borrowed a book. Select a name to see their loans.
      </p>
      <div className="mt-8">
        <RequireSignIn>
          <BorrowerList />
        </RequireSignIn>
      </div>
    </div>
  );
}

function formatDate(value: string | null): string {
  return value ? format(parseISO(value), "d MMM yyyy") : "—";
}

function BorrowerList() {
  const { q = "", borrower: selectedKey } = Route.useSearch();
  const navigate = Route.useNavigate();
  const loans = useLoans();

  const borrowers = groupBorrowers(loans.data ?? []);
  const visible = searchBorrowers(borrowers, q);
  const selected = selectedKey ? borrowers.find((b) => b.key === selectedKey) : undefined;

  function setSearch(next: { q?: string; borrower?: string }) {
    void navigate({ to: ".", search: next, replace: true });
  }

  return (
    <div className="space-y-6">
      <div className="max-w-md space-y-2">
        <Label htmlFor="borrower-search">Search by borrower name or book title</Label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id="borrower-search"
            type="search"
            value={q}
            maxLength={200}
            onChange={(e) =>
              setSearch({
                ...(e.target.value ? { q: e.target.value } : {}),
                ...(selectedKey ? { borrower: selectedKey } : {}),
              })
            }
            placeholder="Search…"
            className="bg-card pl-9"
          />
        </div>
      </div>

      {loans.isPending ? (
        <div className="space-y-3" role="status" aria-label="Loading borrowers">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : loans.isError ? (
        <div className="rounded-xl border bg-card p-8 text-center shadow-card" role="alert">
          <p className="text-destructive">The loans couldn't be loaded.</p>
          <Button variant="outline" className="mt-4" onClick={() => void loans.refetch()}>
            Try again
          </Button>
        </div>
      ) : borrowers.length === 0 ? (
        <div className="rounded-xl border bg-card p-10 text-center shadow-card">
          <h2 className="text-xl font-semibold">No loans yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">Borrowers appear here once you record a loan.</p>
          <Button asChild className="mt-6">
            <Link to="/new-loan">Record the first loan</Link>
          </Button>
        </div>
      ) : visible.length === 0 ? (
        <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground shadow-card">
          No borrower or book matches "{q}".
        </p>
      ) : (
        <ul className="overflow-hidden rounded-xl border bg-card shadow-card">
          {visible.map((b) => (
            <li key={b.key} className="border-b last:border-b-0">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-4 sm:px-6">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => setSearch({ ...(q ? { q } : {}), borrower: b.key })}
                    className="max-w-full truncate text-left font-semibold text-primary underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-hidden"
                  >
                    {b.name}
                  </button>
                  <p className="truncate text-sm text-muted-foreground">{b.email ?? "No email or member ID"}</p>
                </div>
                <div className="flex shrink-0 gap-4 text-right text-sm sm:gap-8">
                  <div>
                    <p className="font-display text-lg font-semibold">{b.total}</p>
                    <p className="text-xs text-muted-foreground">Total</p>
                  </div>
                  <div>
                    <p className="font-display text-lg font-semibold">{b.active}</p>
                    <p className="text-xs text-muted-foreground">Active</p>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Sheet
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSearch(q ? { q } : {});
        }}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {selected ? <BorrowerDetail borrower={selected} /> : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function BorrowerDetail({ borrower }: { borrower: Borrower }) {
  return (
    <>
      <SheetHeader>
        <SheetTitle className="font-display text-2xl">{borrower.name}</SheetTitle>
        <SheetDescription>
          {borrower.email ? `${borrower.email} · ` : ""}
          {borrower.total} {borrower.total === 1 ? "book" : "books"} borrowed, {borrower.active} still out
        </SheetDescription>
      </SheetHeader>
      <ul className="mt-6 space-y-3 px-4 pb-6">
        {borrower.loans.map((loan) => (
          <LoanRow key={loan.id} loan={loan} />
        ))}
      </ul>
    </>
  );
}

function LoanRow({ loan }: { loan: Loan }) {
  const queryClient = useQueryClient();
  const returned = loan.status === "returned";
  const mutation = useMutation({
    mutationFn: () => setLoanStatus(loan.id, returned ? "borrowed" : "returned"),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: loansQueryKey });
      toast.success(returned ? `"${loan.book_title}" is back on loan` : `"${loan.book_title}" marked as returned`);
    },
    onError: () => toast.error("The loan couldn't be updated. Please try again."),
  });

  return (
    <li className="rounded-lg border bg-background p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <p className="font-semibold">{loan.book_title}</p>
          <p className="text-sm text-muted-foreground">{loan.author}</p>
        </div>
        <StatusBadge status={loan.status} />
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Borrowed</dt>
          <dd>{formatDate(loan.borrowed_at)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Due</dt>
          <dd>{formatDate(loan.due_date)}</dd>
        </div>
      </dl>
      <Button
        size="sm"
        variant={returned ? "ghost" : "default"}
        className="mt-3"
        disabled={mutation.isPending}
        onClick={() => mutation.mutate()}
      >
        {mutation.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {returned ? "Mark as borrowed again" : "Mark as returned"}
      </Button>
    </li>
  );
}
