import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: string }) {
  const returned = status === "returned";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        returned ? "bg-returned text-returned-foreground" : "bg-borrowed text-borrowed-foreground",
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {returned ? "Returned" : "Borrowed"}
    </span>
  );
}
