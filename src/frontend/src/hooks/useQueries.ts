import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useActor } from "./useActor";

// We cast actor to any because backendInterface in backend.ts is empty.
// The actual runtime actor has all the methods defined in backend.d.ts.

// ── Elections ─────────────────────────────────────────────────────────────────

export function useGetElections() {
  const { actor, isFetching } = useActor();
  return useQuery<any[]>({
    queryKey: ["elections"],
    queryFn: async () => {
      if (!actor) return [];
      return (actor as any).getElections();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetElection(id: bigint) {
  const { actor, isFetching } = useActor();
  return useQuery<any | null>({
    queryKey: ["election", id.toString()],
    queryFn: async () => {
      if (!actor) return null;
      return (actor as any).getElection(id);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateElection() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      title: string;
      description: string;
      startTime: bigint;
      endTime: bigint;
    }) => {
      if (!actor) throw new Error("Not connected");
      return (actor as any).createElection(
        vars.title,
        vars.description,
        vars.startTime,
        vars.endTime,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["elections"] });
    },
  });
}

export function useUpdateElection() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      id: bigint;
      title: string;
      description: string;
    }) => {
      if (!actor) throw new Error("Not connected");
      return (actor as any).updateElection(
        vars.id,
        vars.title,
        vars.description,
      );
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["elections"] });
      queryClient.invalidateQueries({
        queryKey: ["election", vars.id.toString()],
      });
    },
  });
}

export function useSetElectionStatus() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { id: bigint; status: string }) => {
      if (!actor) throw new Error("Not connected");
      return (actor as any).setElectionStatus(vars.id, vars.status);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["elections"] });
      queryClient.invalidateQueries({
        queryKey: ["election", vars.id.toString()],
      });
    },
  });
}

// ── Candidates ────────────────────────────────────────────────────────────────

export function useGetCandidates(electionId: bigint) {
  const { actor, isFetching } = useActor();
  return useQuery<any[]>({
    queryKey: ["candidates", electionId.toString()],
    queryFn: async () => {
      if (!actor) return [];
      return (actor as any).getCandidates(electionId);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddCandidate() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      electionId: bigint;
      name: string;
      party: string;
      bio: string;
    }) => {
      if (!actor) throw new Error("Not connected");
      return (actor as any).addCandidate(
        vars.electionId,
        vars.name,
        vars.party,
        vars.bio,
      );
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["candidates", vars.electionId.toString()],
      });
    },
  });
}

export function useRemoveCandidate() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { id: bigint; electionId: bigint }) => {
      if (!actor) throw new Error("Not connected");
      return (actor as any).removeCandidate(vars.id);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["candidates", vars.electionId.toString()],
      });
    },
  });
}

// ── Voting ────────────────────────────────────────────────────────────────────

export function useHasVoted(electionId: bigint) {
  const { actor, isFetching } = useActor();
  return useQuery<boolean>({
    queryKey: ["hasVoted", electionId.toString()],
    queryFn: async () => {
      if (!actor) return false;
      return (actor as any).hasVoted(electionId);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCastVote() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { electionId: bigint; candidateId: bigint }) => {
      if (!actor) throw new Error("Not connected");
      return (actor as any).castVote(vars.electionId, vars.candidateId);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["hasVoted", vars.electionId.toString()],
      });
      queryClient.invalidateQueries({
        queryKey: ["results", vars.electionId.toString()],
      });
      queryClient.invalidateQueries({
        queryKey: ["auditLog", vars.electionId.toString()],
      });
    },
  });
}

export function useGetResults(electionId: bigint) {
  const { actor, isFetching } = useActor();
  return useQuery<Array<[bigint, bigint]>>({
    queryKey: ["results", electionId.toString()],
    queryFn: async () => {
      if (!actor) return [];
      return (actor as any).getResults(electionId);
    },
    enabled: !!actor && !isFetching,
  });
}

// ── Monitoring ────────────────────────────────────────────────────────────────

export function useGetAuditLog(electionId: bigint) {
  const { actor, isFetching } = useActor();
  return useQuery<any[]>({
    queryKey: ["auditLog", electionId.toString()],
    queryFn: async () => {
      if (!actor) return [];
      return (actor as any).getAuditLog(electionId);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetAnomalyFlags(electionId: bigint) {
  const { actor, isFetching } = useActor();
  return useQuery<any[]>({
    queryKey: ["anomalyFlags", electionId.toString()],
    queryFn: async () => {
      if (!actor) return [];
      return (actor as any).getAnomalyFlags(electionId);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetFairnessScore(electionId: bigint) {
  const { actor, isFetching } = useActor();
  return useQuery<bigint>({
    queryKey: ["fairnessScore", electionId.toString()],
    queryFn: async () => {
      if (!actor) return 0n;
      return (actor as any).getFairnessScore(electionId);
    },
    enabled: !!actor && !isFetching,
  });
}

// ── Observer Notes ────────────────────────────────────────────────────────────

export function useGetObserverNotes(electionId: bigint) {
  const { actor, isFetching } = useActor();
  return useQuery<any[]>({
    queryKey: ["observerNotes", electionId.toString()],
    queryFn: async () => {
      if (!actor) return [];
      return (actor as any).getObserverNotes(electionId);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddObserverNote() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { electionId: bigint; content: string }) => {
      if (!actor) throw new Error("Not connected");
      return (actor as any).addObserverNote(vars.electionId, vars.content);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["observerNotes", vars.electionId.toString()],
      });
    },
  });
}

// ── Auth / Roles ──────────────────────────────────────────────────────────────

export function useGetUserRole() {
  const { actor, isFetching } = useActor();
  return useQuery<string>({
    queryKey: ["userRole"],
    queryFn: async () => {
      if (!actor) return "guest";
      return (actor as any).getCallerUserRole();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useIsAdmin() {
  const { actor, isFetching } = useActor();
  return useQuery<boolean>({
    queryKey: ["isAdmin"],
    queryFn: async () => {
      if (!actor) return false;
      return (actor as any).isCallerAdmin();
    },
    enabled: !!actor && !isFetching,
  });
}
