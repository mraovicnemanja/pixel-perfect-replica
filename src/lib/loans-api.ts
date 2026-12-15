import { supabase } from "@/integrations/supabase/client";
import type { Loan, LoanFormValues } from "@/lib/loans";

export const loansQueryKey = ["loans"] as const;

const PAGE = 1000;

/** Reads every loan, page by page, newest first. */
export async function fetchAllLoans(): Promise<Loan[]> {
  const all: Loan[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from("loans")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(all.length, all.length + PAGE - 1);
    if (error) throw new Error(error.message);
    all.push(...data);
    if (data.length === 0 || data.length < PAGE) return all;
  }
}

export async function createLoan(values: LoanFormValues, userId: string): Promise<void> {
  const { error } = await supabase.from("loans").insert({
    user_id: userId,
    borrower_name: values.borrower_name,
    borrower_email: values.borrower_email === "" ? null : values.borrower_email,
    book_title: values.book_title,
    author: values.author,
    borrowed_at: values.borrowed_at,
    due_date: values.due_date === "" ? null : values.due_date,
  });
  if (error) throw new Error(error.message);
}

export async function setLoanStatus(id: string, status: "borrowed" | "returned"): Promise<void> {
  const { error } = await supabase.from("loans").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
}
