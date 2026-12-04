export type DeletionExecutionCandidate = {
  requester_id: string;
  target_user_id: string;
  reviewed_by: string | null;
  status: string;
};

export function isEligibleDeletionExecutor(
  candidate: DeletionExecutionCandidate,
  executorId: string,
): boolean {
  return candidate.status === "approved" &&
    candidate.reviewed_by !== null &&
    candidate.requester_id !== executorId &&
    candidate.target_user_id !== executorId &&
    candidate.reviewed_by !== executorId;
}
