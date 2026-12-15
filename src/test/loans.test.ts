import { describe, expect, it } from "vitest";

import { groupBorrowers, loanFormSchema, loanStats, searchBorrowers, type Loan } from "@/lib/loans";

function loan(over: Partial<Loan>): Loan {
  return {
    id: crypto.randomUUID(),
    user_id: null,
    borrower_name: "Ana Petrovic",
    borrower_email: null,
    book_title: "Dune",
    author: "Frank Herbert",
    borrowed_at: "2026-12-01",
    due_date: null,
    status: "borrowed",
    created_at: "2026-12-01T10:00:00Z",
    ...over,
  };
}

const loans = [
  loan({ book_title: "Dune" }),
  loan({ borrower_name: "ana  petrovic", book_title: "Emma", status: "returned" }),
  loan({ borrower_name: "Marko Ilic", book_title: "Ulysses" }),
];

describe("borrowers", () => {
  it("groups loans by borrower name with total and active counts", () => {
    const borrowers = groupBorrowers(loans);
    expect(borrowers.map((b) => [b.name, b.total, b.active])).toEqual([
      ["Ana Petrovic", 2, 1],
      ["Marko Ilic", 1, 1],
    ]);
  });

  it("finds borrowers by name or by book title", () => {
    const borrowers = groupBorrowers(loans);
    expect(searchBorrowers(borrowers, "marko").map((b) => b.name)).toEqual(["Marko Ilic"]);
    expect(searchBorrowers(borrowers, "emma").map((b) => b.name)).toEqual(["Ana Petrovic"]);
  });

  it("counts total loans, active loans and borrowers", () => {
    expect(loanStats(loans)).toEqual({ totalLoans: 3, activeLoans: 2, totalBorrowers: 2 });
  });
});

describe("loan form", () => {
  const valid = {
    borrower_name: "Ana Petrovic",
    borrower_email: "",
    book_title: "Dune",
    author: "Frank Herbert",
    borrowed_at: "2026-12-15",
    due_date: "",
  };

  it("requires borrower name, book title and author", () => {
    expect(loanFormSchema.safeParse(valid).success).toBe(true);
    expect(loanFormSchema.safeParse({ ...valid, borrower_name: "  " }).success).toBe(false);
    expect(loanFormSchema.safeParse({ ...valid, book_title: "" }).success).toBe(false);
    expect(loanFormSchema.safeParse({ ...valid, author: "" }).success).toBe(false);
  });

  it("rejects a due date before the borrowed date", () => {
    expect(loanFormSchema.safeParse({ ...valid, due_date: "2026-12-14" }).success).toBe(false);
    expect(loanFormSchema.safeParse({ ...valid, due_date: "2026-12-29" }).success).toBe(true);
  });
});
