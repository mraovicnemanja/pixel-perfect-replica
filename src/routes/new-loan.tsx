import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { RequireSignIn } from "@/components/RequireSignIn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { loanFormSchema, type LoanFormValues } from "@/lib/loans";
import { createLoan, loansQueryKey } from "@/lib/loans-api";

const description = "Record a new book loan in BiblioTrack: borrower, book, author and due date.";

export const Route = createFileRoute("/new-loan")({
  head: () => ({
    meta: [
      { title: "New Loan — BiblioTrack" },
      { name: "description", content: description },
      { property: "og:title", content: "New Loan — BiblioTrack" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NewLoanPage,
});

function NewLoanPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-semibold">New Loan</h1>
      <p className="mt-2 text-muted-foreground">Record a book that's leaving the library.</p>
      <div className="mt-8">
        <RequireSignIn>
          <LoanForm />
        </RequireSignIn>
      </div>
    </div>
  );
}

type FieldName = keyof LoanFormValues;

function emptyForm(): LoanFormValues {
  return {
    borrower_name: "",
    borrower_email: "",
    book_title: "",
    author: "",
    borrowed_at: format(new Date(), "yyyy-MM-dd"),
    due_date: "",
  };
}

function LoanForm() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [values, setValues] = useState<LoanFormValues>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [saved, setSaved] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (input: LoanFormValues) => {
      if (!user) throw new Error("You need to sign in first.");
      return createLoan(input, user.id);
    },
    onSuccess: async (_data, input) => {
      await queryClient.invalidateQueries({ queryKey: loansQueryKey });
      setSaved(`"${input.book_title}" is now on loan to ${input.borrower_name}.`);
      toast.success("Loan saved");
      setValues(emptyForm());
    },
    onError: () => {
      toast.error("The loan couldn't be saved. Please try again.");
    },
  });

  function set(field: FieldName, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      const { [field]: _removed, ...rest } = prev;
      return rest;
    });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaved(null);
    const parsed = loanFormSchema.safeParse(values);
    if (!parsed.success) {
      const next: Partial<Record<FieldName, string>> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as FieldName | undefined;
        if (field && !next[field]) next[field] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    mutation.mutate(parsed.data);
  }

  function field(name: FieldName, label: string, props: React.ComponentProps<typeof Input> = {}) {
    const error = errors[name];
    return (
      <div className="space-y-2">
        <Label htmlFor={name}>{label}</Label>
        <Input
          id={name}
          name={name}
          value={values[name]}
          onChange={(e) => set(name, e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${name}-error` : undefined}
          {...props}
        />
        {error ? (
          <p id={`${name}-error`} className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 rounded-xl border bg-card p-6 shadow-card sm:p-8">
      {saved ? (
        <div className="flex items-start gap-3 rounded-lg bg-returned px-4 py-3 text-sm text-returned-foreground" role="status">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            Loan saved. {saved}{" "}
            <Link to="/users" className="font-semibold underline underline-offset-4">
              View users &amp; loans
            </Link>
          </p>
        </div>
      ) : null}
      {mutation.isError ? (
        <p className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
          The loan couldn't be saved. Check your connection and try again.
        </p>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2">
        {field("borrower_name", "Borrower's full name", { maxLength: 120, autoComplete: "off", placeholder: "e.g. Ana Petrović" })}
        {field("borrower_email", "Email or member ID (optional)", { maxLength: 255, autoComplete: "off" })}
        {field("book_title", "Book title", { maxLength: 200, placeholder: "e.g. The Bridge on the Drina" })}
        {field("author", "Author", { maxLength: 120, placeholder: "e.g. Ivo Andrić" })}
        {field("borrowed_at", "Borrowed on", { type: "date" })}
        {field("due_date", "Due date (optional)", { type: "date", min: values.borrowed_at })}
      </div>

      <Button type="submit" size="lg" disabled={mutation.isPending} className="w-full sm:w-auto">
        {mutation.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {mutation.isPending ? "Saving…" : "Save loan"}
      </Button>
    </form>
  );
}
