import { createFileRoute, redirect } from "@tanstack/react-router";

// Old address for the loan form; the page lives at /new-loan.
export const Route = createFileRoute("/add-loan")({
  beforeLoad: () => {
    throw redirect({ to: "/new-loan" });
  },
});
