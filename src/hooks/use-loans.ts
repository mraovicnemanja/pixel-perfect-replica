import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/hooks/use-auth";
import { fetchAllLoans, loansQueryKey } from "@/lib/loans-api";

/** Loans are only readable when signed in, so the read waits for a session. */
export function useLoans() {
  const { user } = useAuth();
  return useQuery({ queryKey: loansQueryKey, queryFn: fetchAllLoans, enabled: !!user });
}
