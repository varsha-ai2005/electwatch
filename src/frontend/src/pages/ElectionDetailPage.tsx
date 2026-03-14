import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Link, useParams } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Loader2,
  MessageSquare,
  Moon,
  Send,
  ShieldAlert,
  UserX,
  Vote,
  Zap,
} from "lucide-react";
import { useState } from "react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import FaceVerification from "../components/FaceVerification";
import StatusBadge from "../components/StatusBadge";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useAddObserverNote,
  useCastVote,
  useGetAnomalyFlags,
  useGetAuditLog,
  useGetCandidates,
  useGetElection,
  useGetFairnessScore,
  useGetObserverNotes,
  useGetResults,
  useHasVoted,
} from "../hooks/useQueries";

// Local type aliases
interface Candidate {
  id: bigint;
  name: string;
  party: string;
  bio: string;
  electionId: bigint;
}

interface AnomalyFlag {
  id: bigint;
  electionId: bigint;
  flagType: string;
  timestamp: bigint;
  details: string;
  severity: bigint;
}

interface AuditEntry {
  id: bigint;
  action: string;
  actorId: { toString: () => string };
  electionId: bigint;
  timestamp: bigint;
  details: string;
}

interface ObserverNote {
  id: bigint;
  content: string;
  authorId: { toString: () => string };
  electionId: bigint;
  timestamp: bigint;
}

function formatDate(ns: bigint) {
  return new Date(Number(ns / 1_000_000n)).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function shortPrincipal(p: { toString: () => string }) {
  const s = p.toString();
  return s.length > 12 ? `${s.slice(0, 8)}…${s.slice(-4)}` : s;
}

const ANOMALY_CONFIG: Record<
  string,
  { label: string; icon: React.ElementType; className: string }
> = {
  burstVoting: {
    label: "Burst Voting",
    icon: Zap,
    className: "bg-warning/15 text-warning-foreground border-warning/30",
  },
  duplicateAttempt: {
    label: "Duplicate Attempt",
    icon: UserX,
    className: "bg-destructive/15 text-destructive border-destructive/30",
  },
  offHours: {
    label: "Off-Hours Activity",
    icon: Moon,
    className: "bg-secondary/80 text-secondary-foreground border-border",
  },
};

// ── Vote Tab ──────────────────────────────────────────────────────────────────
function VoteTab({
  electionId,
  status,
}: { electionId: bigint; status: string }) {
  const { identity } = useInternetIdentity();
  const isAuthenticated = !!identity;
  const { data: candidates, isLoading } = useGetCandidates(electionId);
  const { data: hasVoted } = useHasVoted(electionId);
  const castVote = useCastVote();
  const [votingFor, setVotingFor] = useState<bigint | null>(null);
  const [isFaceVerified, setIsFaceVerified] = useState(false);

  const handleVote = async (candidate: Candidate) => {
    setVotingFor(candidate.id);
    try {
      await castVote.mutateAsync({ electionId, candidateId: candidate.id });
      toast.success(`Vote cast for ${candidate.name}`);
    } catch {
      toast.error("Failed to cast vote. Please try again.");
    } finally {
      setVotingFor(null);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3" data-ocid="election.vote.loading_state">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (status !== "active") {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <ShieldAlert className="w-12 h-12 text-muted-foreground/40 mb-3" />
        <h3 className="font-display font-semibold text-foreground mb-1">
          Voting {status === "draft" ? "Not Yet Open" : "Has Closed"}
        </h3>
        <p className="text-sm text-muted-foreground">
          This election is currently{" "}
          <StatusBadge status={status} className="inline-flex" />. Voting is
          only available when active.
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Vote className="w-12 h-12 text-muted-foreground/40 mb-3" />
        <h3 className="font-display font-semibold text-foreground mb-1">
          Login to Vote
        </h3>
        <p className="text-sm text-muted-foreground">
          You must be logged in to cast your vote.
        </p>
      </div>
    );
  }

  if (hasVoted) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <CheckCircle2 className="w-12 h-12 text-success mb-3" />
        <h3 className="font-display font-semibold text-foreground mb-1">
          Vote Recorded
        </h3>
        <p className="text-sm text-muted-foreground">
          Your vote has been securely recorded on the blockchain.
        </p>
      </div>
    );
  }

  if (!candidates?.length) {
    return (
      <div
        data-ocid="election.candidates.empty_state"
        className="flex flex-col items-center justify-center py-12 text-center"
      >
        <Vote className="w-12 h-12 text-muted-foreground/40 mb-3" />
        <p className="text-sm text-muted-foreground">
          No candidates registered yet.
        </p>
      </div>
    );
  }

  // ─ Face Verification Gate ───────────────────────────────────────────
  if (!isFaceVerified) {
    return (
      <div className="py-4">
        {/* Step indicator */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-success text-success-foreground flex items-center justify-center text-xs font-bold">
              ✓
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              Logged In
            </span>
          </div>
          <div className="w-8 h-px bg-border" />
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">
              2
            </div>
            <span className="text-xs font-medium text-foreground">
              Verify Face
            </span>
          </div>
          <div className="w-8 h-px bg-border" />
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-xs font-bold">
              3
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              Cast Vote
            </span>
          </div>
        </div>
        <FaceVerification onVerified={() => setIsFaceVerified(true)} />
      </div>
    );
  }

  // ─ Candidate cards (after verification) ─────────────────────────────
  return (
    <div className="space-y-4">
      {/* Verified banner */}
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-success/10 border border-success/25">
        <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
        <p className="text-sm font-medium text-success">
          Identity verified — select a candidate to cast your vote
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(candidates as Candidate[]).map((candidate, idx) => (
          <Card
            key={candidate.id.toString()}
            className="flex flex-col h-full border-border hover:border-primary/40 hover:shadow-elevated transition-all shadow-card"
            data-ocid={`election.candidate.item.${idx + 1}`}
          >
            <CardHeader className="pb-3">
              <div className="flex items-start gap-2">
                <div>
                  <CardTitle className="font-display text-base font-bold text-foreground">
                    {candidate.name}
                  </CardTitle>
                  <Badge
                    variant="outline"
                    className="mt-1 text-xs text-muted-foreground"
                  >
                    {candidate.party}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col gap-3">
              <p className="text-sm text-muted-foreground flex-1 leading-relaxed">
                {candidate.bio || "No biography provided."}
              </p>
              <Button
                className="w-full mt-auto"
                onClick={() => handleVote(candidate)}
                disabled={castVote.isPending}
                data-ocid={`election.candidate.vote_button.${idx + 1}`}
              >
                {votingFor === candidate.id ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Casting Vote…
                  </>
                ) : (
                  <>
                    <Vote className="w-4 h-4 mr-2" />
                    Cast Vote
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ── Results Tab ───────────────────────────────────────────────────────────────
function ResultsTab({ electionId }: { electionId: bigint }) {
  const { data: results, isLoading: resultsLoading } =
    useGetResults(electionId);
  const { data: candidates } = useGetCandidates(electionId);
  const { data: fairnessScore, isLoading: scoreLoading } =
    useGetFairnessScore(electionId);

  const score = fairnessScore !== undefined ? Number(fairnessScore) : null;
  const scoreCls =
    score === null
      ? ""
      : score >= 80
        ? "fairness-high"
        : score >= 60
          ? "fairness-mid"
          : "fairness-low";

  const totalVotes = results?.reduce((s, [, c]) => s + Number(c), 0) ?? 0;

  const chartData = (results ?? []).map(([candidateId, count]) => {
    const candidate = (candidates as Candidate[] | undefined)?.find(
      (c) => c.id === candidateId,
    );
    return {
      name: candidate?.name ?? `ID ${candidateId}`,
      votes: Number(count),
    };
  });

  const sortedChart = [...chartData].sort((a, b) => b.votes - a.votes);

  if (resultsLoading || scoreLoading) {
    return (
      <Skeleton
        className="h-64 w-full rounded-lg"
        data-ocid="election.results.loading_state"
      />
    );
  }

  return (
    <div className="space-y-6">
      {score !== null && (
        <div
          className={`flex items-center justify-between p-5 rounded-xl border-2 ${scoreCls}`}
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider opacity-70">
              AI Fairness Score
            </p>
            <p className="font-display text-4xl font-bold mt-1">
              {score}
              <span className="text-xl font-normal opacity-60">/100</span>
            </p>
            <p className="text-sm mt-1 opacity-80">
              {score >= 80
                ? "✓ High integrity — no significant anomalies detected"
                : score >= 60
                  ? "⚠ Moderate concerns — review anomaly flags"
                  : "✗ Significant integrity concerns — immediate review required"}
            </p>
          </div>
          <ShieldAlert className="w-12 h-12 opacity-30" />
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <Card className="border-border shadow-card">
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
              Total Votes
            </p>
            <p className="font-mono text-2xl font-bold text-foreground tabular-nums">
              {totalVotes.toLocaleString()}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border shadow-card">
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
              Candidates
            </p>
            <p className="font-mono text-2xl font-bold text-foreground tabular-nums">
              {chartData.length}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border shadow-card">
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
              Leading
            </p>
            <p className="text-sm font-semibold text-foreground truncate">
              {sortedChart[0]?.name ?? "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      {chartData.length > 0 ? (
        <Card className="border-border shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base">
              Vote Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={chartData}
                margin={{ top: 4, right: 8, left: -16, bottom: 0 }}
              >
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "white",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    fontSize: 12,
                  }}
                  formatter={(value: number) => [
                    value.toLocaleString(),
                    "Votes",
                  ]}
                />
                <Bar
                  dataKey="votes"
                  fill="oklch(0.33 0.13 258)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      ) : (
        <div
          data-ocid="election.results.empty_state"
          className="py-10 text-center text-muted-foreground"
        >
          <BarChart3 className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">No results available yet.</p>
        </div>
      )}
    </div>
  );
}

// ── Anomalies Tab ─────────────────────────────────────────────────────────────
function AnomaliesTab({ electionId }: { electionId: bigint }) {
  const { data: flags, isLoading } = useGetAnomalyFlags(electionId);

  if (isLoading) {
    return (
      <Skeleton
        className="h-40 w-full"
        data-ocid="election.anomalies.loading_state"
      />
    );
  }

  const typedFlags = (flags ?? []) as AnomalyFlag[];
  const critical = typedFlags.filter((f) => Number(f.severity) >= 7).length;
  const moderate = typedFlags.filter(
    (f) => Number(f.severity) >= 4 && Number(f.severity) < 7,
  ).length;

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-muted/60 border border-border">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
          AI Analysis Summary
        </p>
        <p className="text-sm text-foreground">
          {!typedFlags.length
            ? "No anomalies detected. This election shows normal voting patterns."
            : `Detected ${typedFlags.length} anomal${
                typedFlags.length !== 1 ? "ies" : "y"
              } — ${critical} critical, ${moderate} moderate. ${
                critical > 0
                  ? "Immediate review recommended."
                  : "Monitor closely for escalation."
              }`}
        </p>
      </div>

      {!typedFlags.length ? (
        <div
          data-ocid="election.anomalies.empty_state"
          className="py-10 text-center"
        >
          <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-success opacity-60" />
          <p className="text-sm text-muted-foreground">
            No anomaly flags detected.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {typedFlags.map((flag, idx) => {
            const cfg =
              ANOMALY_CONFIG[flag.flagType] ?? ANOMALY_CONFIG.burstVoting;
            const Icon = cfg.icon;
            return (
              <div
                key={flag.id.toString()}
                className={`flex gap-4 p-4 rounded-lg border ${cfg.className}`}
                data-ocid={`election.anomalies.item.${idx + 1}`}
              >
                <Icon className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-semibold">{cfg.label}</span>
                    <span className="text-xs font-mono opacity-70">
                      {formatDate(flag.timestamp)}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed opacity-80">
                    {flag.details}
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className={`shrink-0 text-xs font-mono ${cfg.className}`}
                >
                  Sev {flag.severity.toString()}
                </Badge>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Audit Log Tab ─────────────────────────────────────────────────────────────
function AuditLogTab({ electionId }: { electionId: bigint }) {
  const { data: entries, isLoading } = useGetAuditLog(electionId);

  if (isLoading) {
    return (
      <Skeleton
        className="h-40 w-full"
        data-ocid="election.audit.loading_state"
      />
    );
  }

  const typedEntries = (entries ?? []) as AuditEntry[];

  if (!typedEntries.length) {
    return (
      <div data-ocid="election.audit.empty_state" className="py-10 text-center">
        <ClipboardList className="w-10 h-10 mx-auto mb-2 opacity-30" />
        <p className="text-sm text-muted-foreground">No audit entries yet.</p>
      </div>
    );
  }

  return (
    <div
      className="rounded-lg border border-border overflow-hidden"
      data-ocid="election.audit.table"
    >
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="text-xs font-semibold uppercase tracking-wide">
              Time
            </TableHead>
            <TableHead className="text-xs font-semibold uppercase tracking-wide">
              Action
            </TableHead>
            <TableHead className="text-xs font-semibold uppercase tracking-wide hidden sm:table-cell">
              Actor
            </TableHead>
            <TableHead className="text-xs font-semibold uppercase tracking-wide hidden md:table-cell">
              Details
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {typedEntries.map((entry, idx) => (
            <TableRow
              key={entry.id.toString()}
              data-ocid={`election.audit.row.${idx + 1}`}
            >
              <TableCell className="text-xs font-mono text-muted-foreground whitespace-nowrap">
                {formatDate(entry.timestamp)}
              </TableCell>
              <TableCell className="text-sm font-medium">
                {entry.action}
              </TableCell>
              <TableCell className="text-xs font-mono text-muted-foreground hidden sm:table-cell">
                {shortPrincipal(entry.actorId)}
              </TableCell>
              <TableCell className="text-xs text-muted-foreground hidden md:table-cell max-w-xs truncate">
                {entry.details}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

// ── Observer Notes Tab ────────────────────────────────────────────────────────
function ObserverNotesTab({ electionId }: { electionId: bigint }) {
  const { identity } = useInternetIdentity();
  const isAuthenticated = !!identity;
  const { data: notes, isLoading } = useGetObserverNotes(electionId);
  const addNote = useAddObserverNote();
  const [content, setContent] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    try {
      await addNote.mutateAsync({ electionId, content: content.trim() });
      setContent("");
      toast.success("Observer note added");
    } catch {
      toast.error("Failed to add note.");
    }
  };

  if (isLoading) {
    return (
      <Skeleton
        className="h-40 w-full"
        data-ocid="election.notes.loading_state"
      />
    );
  }

  const typedNotes = (notes ?? []) as ObserverNote[];

  return (
    <div className="space-y-5">
      {isAuthenticated && (
        <form onSubmit={handleSubmit} className="space-y-3">
          <Textarea
            placeholder="Add an observer note… (observations, concerns, or context)"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={3}
            className="resize-none"
            data-ocid="election.notes.textarea"
          />
          <Button
            type="submit"
            size="sm"
            disabled={!content.trim() || addNote.isPending}
            data-ocid="election.notes.submit_button"
          >
            {addNote.isPending ? (
              <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5 mr-2" />
            )}
            Add Note
          </Button>
        </form>
      )}

      <Separator />

      {!typedNotes.length ? (
        <div
          data-ocid="election.notes.empty_state"
          className="py-8 text-center"
        >
          <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm text-muted-foreground">
            No observer notes yet.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {typedNotes.map((note, idx) => (
            <div
              key={note.id.toString()}
              className="p-4 rounded-lg bg-muted/40 border border-border"
              data-ocid={`election.notes.item.${idx + 1}`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-mono text-muted-foreground">
                  {shortPrincipal(note.authorId)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {formatDate(note.timestamp)}
                </span>
              </div>
              <p className="text-sm text-foreground leading-relaxed">
                {note.content}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function ElectionDetailPage() {
  const { id } = useParams({ from: "/election/$id" });
  const electionId = BigInt(id);
  const { data: election, isLoading } = useGetElection(electionId);

  if (isLoading) {
    return (
      <div
        className="container mx-auto max-w-5xl px-4 py-8 space-y-4"
        data-ocid="election.loading_state"
      >
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!election) {
    return (
      <div
        className="container mx-auto max-w-5xl px-4 py-16 text-center"
        data-ocid="election.error_state"
      >
        <ShieldAlert className="w-12 h-12 mx-auto mb-4 text-destructive opacity-60" />
        <h2 className="font-display text-xl font-bold mb-2">
          Election Not Found
        </h2>
        <p className="text-muted-foreground mb-4">
          This election does not exist or has been removed.
        </p>
        <Link to="/">
          <Button variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Elections
          </Button>
        </Link>
      </div>
    );
  }

  const status = (election.status as string) ?? "draft";

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
        data-ocid="election.back_link"
      >
        <ArrowLeft className="w-4 h-4" />
        All Elections
      </Link>

      <div className="mb-8">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="font-display text-3xl font-bold text-foreground">
                {election.title}
              </h1>
              <StatusBadge status={status} />
            </div>
            <p className="text-muted-foreground leading-relaxed mb-3">
              {election.description}
            </p>
            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
              <span>
                Start:{" "}
                <strong className="text-foreground">
                  {formatDate(election.startTime as bigint)}
                </strong>
              </span>
              <span>
                End:{" "}
                <strong className="text-foreground">
                  {formatDate(election.endTime as bigint)}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      <Tabs defaultValue="vote">
        <TabsList className="w-full sm:w-auto mb-6 grid grid-cols-5 sm:flex">
          <TabsTrigger value="vote" data-ocid="election.vote_tab">
            <Vote className="w-3.5 h-3.5 mr-1.5 hidden sm:inline" />
            Vote
          </TabsTrigger>
          <TabsTrigger value="results" data-ocid="election.results_tab">
            <BarChart3 className="w-3.5 h-3.5 mr-1.5 hidden sm:inline" />
            Results
          </TabsTrigger>
          <TabsTrigger value="anomalies" data-ocid="election.anomalies_tab">
            <AlertTriangle className="w-3.5 h-3.5 mr-1.5 hidden sm:inline" />
            Anomalies
          </TabsTrigger>
          <TabsTrigger value="audit" data-ocid="election.audit_tab">
            <ClipboardList className="w-3.5 h-3.5 mr-1.5 hidden sm:inline" />
            Audit
          </TabsTrigger>
          <TabsTrigger value="notes" data-ocid="election.notes_tab">
            <MessageSquare className="w-3.5 h-3.5 mr-1.5 hidden sm:inline" />
            Notes
          </TabsTrigger>
        </TabsList>

        <TabsContent value="vote">
          <VoteTab
            key={electionId.toString()}
            electionId={electionId}
            status={status}
          />
        </TabsContent>
        <TabsContent value="results">
          <ResultsTab electionId={electionId} />
        </TabsContent>
        <TabsContent value="anomalies">
          <AnomaliesTab electionId={electionId} />
        </TabsContent>
        <TabsContent value="audit">
          <AuditLogTab electionId={electionId} />
        </TabsContent>
        <TabsContent value="notes">
          <ObserverNotesTab electionId={electionId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
