import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Calendar,
  ChevronRight,
  Clock,
  Shield,
} from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import { useGetElections } from "../hooks/useQueries";

const FEATURES = [
  {
    icon: Activity,
    title: "Real-time Monitoring",
    desc: "Live anomaly detection across voting patterns, timing, and duplicate attempts.",
  },
  {
    icon: BarChart3,
    title: "Transparent Results",
    desc: "Immutable on-chain results with full audit trail accessible to all observers.",
  },
  {
    icon: AlertTriangle,
    title: "AI Fairness Score",
    desc: "Machine-learning analysis rating each election 0–100 for integrity.",
  },
];

function formatDate(ns: bigint) {
  return new Date(Number(ns / 1_000_000n)).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function HomePage() {
  const { data: elections, isLoading } = useGetElections();

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="grid-bg absolute inset-0 opacity-50" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background" />
        <div className="relative container mx-auto max-w-7xl px-4 py-20 md:py-28">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
              <Shield className="w-3.5 h-3.5" />
              Powered by Internet Computer Protocol
            </div>
            <h1 className="font-display text-5xl md:text-6xl font-bold text-foreground leading-[1.1] tracking-tight mb-4">
              Fair Elections,
              <br />
              <span className="text-primary">Verified On-Chain</span>
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed mb-8 max-w-xl">
              ElectWatch combines AI anomaly detection with blockchain
              immutability to deliver transparent, tamper-proof election
              monitoring for democratic processes worldwide.
            </p>
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              {FEATURES.map((f) => (
                <span key={f.title} className="flex items-center gap-1.5">
                  <f.icon className="w-4 h-4 text-primary" />
                  {f.title}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="container mx-auto max-w-7xl px-4 py-12">
        {/* Feature cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-14">
          {FEATURES.map((f) => (
            <Card
              key={f.title}
              className="h-full border-border shadow-card hover:shadow-elevated transition-shadow"
            >
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                    <f.icon className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="font-display font-semibold text-foreground">
                    {f.title}
                  </h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {f.desc}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Elections List */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-foreground">
              Elections
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {elections?.length ?? 0} election
              {elections?.length !== 1 ? "s" : ""} monitored
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3" data-ocid="elections.loading_state">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-lg" />
            ))}
          </div>
        ) : !elections?.length ? (
          <div
            data-ocid="elections.empty_state"
            className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-border rounded-xl bg-muted/30"
          >
            <Shield className="w-12 h-12 text-muted-foreground/40 mb-4" />
            <h3 className="font-display font-semibold text-foreground mb-1">
              No elections yet
            </h3>
            <p className="text-sm text-muted-foreground">
              Elections created by administrators will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3" data-ocid="elections.list">
            {elections.map((election, idx) => (
              <div
                key={election.id.toString()}
                data-ocid={`elections.item.${idx + 1}`}
              >
                <Link
                  to="/election/$id"
                  params={{ id: election.id.toString() }}
                >
                  <Card className="group hover:border-primary/40 hover:shadow-elevated transition-all cursor-pointer border-border shadow-card">
                    <CardContent className="py-4 px-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-display font-semibold text-foreground text-base truncate group-hover:text-primary transition-colors">
                              {election.title}
                            </h3>
                            <StatusBadge status={election.status as string} />
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-1 mb-2">
                            {election.description}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {formatDate(election.startTime)}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Ends {formatDate(election.endTime)}
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors shrink-0 mt-1" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
