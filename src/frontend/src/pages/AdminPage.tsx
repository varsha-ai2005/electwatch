import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Loader2,
  Pencil,
  Plus,
  ShieldOff,
  Trash2,
  UserX,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import StatusBadge from "../components/StatusBadge";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useAddCandidate,
  useCreateElection,
  useGetCandidates,
  useGetElections,
  useIsAdmin,
  useRemoveCandidate,
  useSetElectionStatus,
  useUpdateElection,
} from "../hooks/useQueries";

// Local type aliases (backend.ts exports empty interface; real types are in backend.d.ts)
interface Election {
  id: bigint;
  title: string;
  description: string;
  status: string;
  startTime: bigint;
  endTime: bigint;
}

interface Candidate {
  id: bigint;
  name: string;
  party: string;
  bio: string;
  electionId: bigint;
}

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "active", label: "Active" },
  { value: "closed", label: "Closed" },
  { value: "results", label: "Results" },
];

function dateToNs(dateStr: string): bigint {
  return BigInt(new Date(dateStr).getTime()) * 1_000_000n;
}

// ── Create Election Dialog ────────────────────────────────────────────────────
function CreateElectionDialog() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    startTime: "",
    endTime: "",
  });
  const createElection = useCreateElection();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.startTime || !form.endTime) {
      toast.error("Please fill in all required fields.");
      return;
    }
    try {
      await createElection.mutateAsync({
        title: form.title,
        description: form.description,
        startTime: dateToNs(form.startTime),
        endTime: dateToNs(form.endTime),
      });
      toast.success("Election created successfully");
      setForm({ title: "", description: "", startTime: "", endTime: "" });
      setOpen(false);
    } catch {
      toast.error("Failed to create election.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button data-ocid="admin.create_election_button">
          <Plus className="w-4 h-4 mr-2" />
          Create Election
        </Button>
      </DialogTrigger>
      <DialogContent
        className="sm:max-w-lg"
        data-ocid="admin.create_election.dialog"
      >
        <DialogHeader>
          <DialogTitle className="font-display">
            Create New Election
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="c-title">Title *</Label>
            <Input
              id="c-title"
              placeholder="e.g. Presidential Election 2026"
              value={form.title}
              onChange={(e) =>
                setForm((p) => ({ ...p, title: e.target.value }))
              }
              data-ocid="admin.election_title_input"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="c-desc">Description</Label>
            <Textarea
              id="c-desc"
              placeholder="Brief description of this election…"
              value={form.description}
              onChange={(e) =>
                setForm((p) => ({ ...p, description: e.target.value }))
              }
              rows={3}
              className="resize-none"
              data-ocid="admin.election_description_input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="c-start">Start Date *</Label>
              <Input
                id="c-start"
                type="datetime-local"
                value={form.startTime}
                onChange={(e) =>
                  setForm((p) => ({ ...p, startTime: e.target.value }))
                }
                data-ocid="admin.election_start_input"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-end">End Date *</Label>
              <Input
                id="c-end"
                type="datetime-local"
                value={form.endTime}
                onChange={(e) =>
                  setForm((p) => ({ ...p, endTime: e.target.value }))
                }
                data-ocid="admin.election_end_input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              data-ocid="admin.create_election.cancel_button"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createElection.isPending}
              data-ocid="admin.submit_button"
            >
              {createElection.isPending && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              Create Election
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Edit Election Dialog ──────────────────────────────────────────────────────
function EditElectionDialog({ election }: { election: Election }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(election.title);
  const [description, setDescription] = useState(election.description);
  const updateElection = useUpdateElection();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateElection.mutateAsync({ id: election.id, title, description });
      toast.success("Election updated");
      setOpen(false);
    } catch {
      toast.error("Failed to update election.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          data-ocid="admin.election.edit_button"
        >
          <Pencil className="w-3.5 h-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent
        className="sm:max-w-lg"
        data-ocid="admin.edit_election.dialog"
      >
        <DialogHeader>
          <DialogTitle className="font-display">Edit Election</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              data-ocid="admin.edit_election_title_input"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="resize-none"
              data-ocid="admin.edit_election_description_input"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              data-ocid="admin.edit_election.cancel_button"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={updateElection.isPending}
              data-ocid="admin.edit_election.save_button"
            >
              {updateElection.isPending && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Candidate Manager ─────────────────────────────────────────────────────────
function CandidateManager({ electionId }: { electionId: bigint }) {
  const { data: candidates } = useGetCandidates(electionId);
  const addCandidate = useAddCandidate();
  const removeCandidate = useRemoveCandidate();
  const [form, setForm] = useState({ name: "", party: "", bio: "" });
  const [removing, setRemoving] = useState<bigint | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.party) {
      toast.error("Name and party are required.");
      return;
    }
    try {
      await addCandidate.mutateAsync({ electionId, ...form });
      toast.success("Candidate added");
      setForm({ name: "", party: "", bio: "" });
    } catch {
      toast.error("Failed to add candidate.");
    }
  };

  const handleRemove = async (candidate: Candidate) => {
    setRemoving(candidate.id);
    try {
      await removeCandidate.mutateAsync({ id: candidate.id, electionId });
      toast.success(`${candidate.name} removed`);
    } catch {
      toast.error("Failed to remove candidate.");
    } finally {
      setRemoving(null);
    }
  };

  const typedCandidates = (candidates ?? []) as Candidate[];

  return (
    <div className="mt-4 space-y-4">
      <form
        onSubmit={handleAdd}
        className="grid grid-cols-1 sm:grid-cols-3 gap-2"
      >
        <Input
          placeholder="Candidate name *"
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          data-ocid="admin.add_candidate_name_input"
        />
        <Input
          placeholder="Party *"
          value={form.party}
          onChange={(e) => setForm((p) => ({ ...p, party: e.target.value }))}
          data-ocid="admin.add_candidate_party_input"
        />
        <div className="flex gap-2">
          <Input
            placeholder="Bio"
            value={form.bio}
            onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
            className="flex-1"
            data-ocid="admin.add_candidate_input"
          />
          <Button
            type="submit"
            size="sm"
            disabled={addCandidate.isPending}
            data-ocid="admin.add_candidate_button"
          >
            {addCandidate.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
          </Button>
        </div>
      </form>

      {typedCandidates.length > 0 ? (
        <div className="divide-y divide-border rounded-lg border border-border overflow-hidden">
          {typedCandidates.map((candidate, idx) => (
            <div
              key={candidate.id.toString()}
              className="flex items-center justify-between px-4 py-3 bg-card"
              data-ocid={`admin.candidate.item.${idx + 1}`}
            >
              <div className="min-w-0">
                <span className="font-medium text-sm text-foreground">
                  {candidate.name}
                </span>
                <span className="text-xs text-muted-foreground ml-2">
                  · {candidate.party}
                </span>
                {candidate.bio && (
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {candidate.bio}
                  </p>
                )}
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive shrink-0 ml-2"
                onClick={() => handleRemove(candidate)}
                disabled={removing === candidate.id}
                data-ocid={`admin.candidate.delete_button.${idx + 1}`}
              >
                {removing === candidate.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-4 border border-dashed border-border rounded-lg">
          No candidates yet. Add the first candidate above.
        </p>
      )}
    </div>
  );
}

// ── Election Admin Card ───────────────────────────────────────────────────────
function ElectionAdminCard({
  election,
  index,
}: { election: Election; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const setStatus = useSetElectionStatus();

  const handleStatusChange = async (newStatus: string) => {
    try {
      await setStatus.mutateAsync({ id: election.id, status: newStatus });
      toast.success("Status updated");
    } catch {
      toast.error("Failed to update status.");
    }
  };

  return (
    <Card
      className="border-border shadow-card"
      data-ocid={`admin.election.item.${index + 1}`}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="font-display text-base font-bold">
                {election.title}
              </CardTitle>
              <StatusBadge status={election.status as string} />
            </div>
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
              {election.description || "No description"}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <EditElectionDialog election={election} />
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setExpanded((p) => !p)}
              data-ocid={`admin.election.toggle.${index + 1}`}
            >
              {expanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground font-medium">
            Status:
          </span>
          <Select
            value={election.status as string}
            onValueChange={handleStatusChange}
            disabled={setStatus.isPending}
          >
            <SelectTrigger
              className="w-36 h-7 text-xs"
              data-ocid={`admin.election.status_select.${index + 1}`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((opt) => (
                <SelectItem
                  key={opt.value}
                  value={opt.value}
                  className="text-xs"
                >
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {setStatus.isPending && (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
          )}
        </div>

        {expanded && (
          <>
            <Separator className="my-4" />
            <div>
              <p className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                Candidates
              </p>
              <CandidateManager electionId={election.id} />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ── Main Admin Page ───────────────────────────────────────────────────────────
export default function AdminPage() {
  const { identity } = useInternetIdentity();
  const isAuthenticated = !!identity;
  const { data: isAdmin, isLoading: adminLoading } = useIsAdmin();
  const { data: elections, isLoading: electionsLoading } = useGetElections();

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldOff className="w-14 h-14 mx-auto mb-4 text-muted-foreground/40" />
        <h2 className="font-display text-2xl font-bold mb-2">
          Authentication Required
        </h2>
        <p className="text-muted-foreground">
          Please log in to access the admin dashboard.
        </p>
      </div>
    );
  }

  if (adminLoading) {
    return (
      <div
        className="container mx-auto max-w-5xl px-4 py-8 space-y-4"
        data-ocid="admin.loading_state"
      >
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div
        className="container mx-auto max-w-2xl px-4 py-20 text-center"
        data-ocid="admin.error_state"
      >
        <UserX className="w-14 h-14 mx-auto mb-4 text-destructive/60" />
        <h2 className="font-display text-2xl font-bold mb-2">Access Denied</h2>
        <p className="text-muted-foreground">
          You do not have administrator privileges. Contact an existing admin to
          request access.
        </p>
      </div>
    );
  }

  const typedElections = (elections ?? []) as Election[];

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8">
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">
            Admin Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage elections, candidates, and monitor platform activity.
          </p>
        </div>
        <CreateElectionDialog />
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-semibold text-foreground">
            Elections
            <span className="ml-2 text-base font-normal text-muted-foreground">
              ({typedElections.length})
            </span>
          </h2>
        </div>

        {electionsLoading ? (
          <div className="space-y-3" data-ocid="admin.elections.loading_state">
            {[1, 2].map((i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        ) : !typedElections.length ? (
          <div
            data-ocid="admin.elections.empty_state"
            className="py-16 text-center border border-dashed border-border rounded-xl bg-muted/20"
          >
            <Calendar className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
            <h3 className="font-display font-semibold mb-1">
              No elections yet
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              Create your first election to get started.
            </p>
            <CreateElectionDialog />
          </div>
        ) : (
          <div className="space-y-4">
            {typedElections.map((election, idx) => (
              <ElectionAdminCard
                key={election.id.toString()}
                election={election}
                index={idx}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
