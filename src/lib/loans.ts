import { z } from "zod";

import type { Tables } from "@/integrations/supabase/types";

export type Loan = Tables<"loans">;

export interface Borrower {
  key: string;
  name: string;
  email: string | null;
  loans: Loan[];
  total: number;
  active: number;
}

/** Two loans belong to the same borrower when their names match ignoring case and extra spaces. */
export function borrowerKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

export function groupBorrowers(loans: Loan[]): Borrower[] {
  const byKey = new Map<string, Borrower>();
  for (const loan of loans) {
    const key = borrowerKey(loan.borrower_name);
    let borrower = byKey.get(key);
    if (!borrower) {
      borrower = {
        key,
        name: loan.borrower_name.trim().replace(/\s+/g, " "),
        email: null,
        loans: [],
        total: 0,
        active: 0,
      };
      byKey.set(key, borrower);
    }
    borrower.loans.push(loan);
    borrower.total += 1;
    if (loan.status === "borrowed") borrower.active += 1;
    if (!borrower.email && loan.borrower_email) borrower.email = loan.borrower_email;
  }
  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Keeps borrowers whose name, or one of whose book titles, contains the search text. */
export function searchBorrowers(borrowers: Borrower[], query: string): Borrower[] {
  const q = query.trim().toLowerCase();
  if (!q) return borrowers;
  return borrowers.filter(
    (b) =>
      b.name.toLowerCase().includes(q) ||
      b.loans.some((loan) => loan.book_title.toLowerCase().includes(q)),
  );
}

export function loanStats(loans: Loan[]) {
  return {
    totalLoans: loans.length,
    activeLoans: loans.filter((loan) => loan.status === "borrowed").length,
    totalBorrowers: new Set(loans.map((loan) => borrowerKey(loan.borrower_name))).size,
  };
}

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export const loanFormSchema = z
  .object({
    borrower_name: z
      .string()
      .trim()
      .min(1, "Enter the borrower's full name")
      .max(120, "Name must be 120 characters or fewer"),
    borrower_email: z.string().trim().max(255, "Must be 255 characters or fewer"),
    book_title: z
      .string()
      .trim()
      .min(1, "Enter the book title")
      .max(200, "Title must be 200 characters or fewer"),
    author: z
      .string()
      .trim()
      .min(1, "Enter the author")
      .max(120, "Author must be 120 characters or fewer"),
    borrowed_at: z.string().regex(isoDate, "Choose the date the book was borrowed"),
    due_date: z.string().refine((v) => v === "" || isoDate.test(v), "Choose a valid due date"),
  })
  .refine((v) => v.due_date === "" || v.due_date >= v.borrowed_at, {
    path: ["due_date"],
    message: "Due date can't be before the borrowed date",
  });

export type LoanFormValues = z.infer<typeof loanFormSchema>;
