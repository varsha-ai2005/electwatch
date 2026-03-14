import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  draft: {
    label: "Draft",
    className: "bg-muted text-muted-foreground border-border hover:bg-muted",
  },
  active: {
    label: "Active",
    className:
      "bg-success/15 text-success border-success/30 hover:bg-success/20",
  },
  closed: {
    label: "Closed",
    className:
      "bg-warning/15 text-warning-foreground border-warning/30 hover:bg-warning/20",
  },
  results: {
    label: "Results",
    className:
      "bg-primary/15 text-primary border-primary/30 hover:bg-primary/20",
  },
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export default function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? {
    label: status,
    className: "bg-muted text-muted-foreground",
  };

  return (
    <Badge
      variant="outline"
      className={cn(
        "text-xs font-semibold tracking-wide uppercase",
        config.className,
        className,
      )}
    >
      {status === "active" && (
        <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
      )}
      {config.label}
    </Badge>
  );
}
