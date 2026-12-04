import { describe, expect, it } from "vitest";
import { isEligibleDeletionExecutor } from "./deletion-workflow";

const approvedRequest = {
  requester_id: "requester",
  target_user_id: "target",
  reviewed_by: "reviewer",
  status: "approved",
};

describe("deletion execution eligibility", () => {
  it("allows only an independent executor after approval", () => {
    expect(isEligibleDeletionExecutor(approvedRequest, "executor")).toBe(true);
    expect(isEligibleDeletionExecutor(approvedRequest, "reviewer")).toBe(false);
    expect(isEligibleDeletionExecutor(approvedRequest, "requester")).toBe(false);
    expect(isEligibleDeletionExecutor(approvedRequest, "target")).toBe(false);
    expect(isEligibleDeletionExecutor({ ...approvedRequest, status: "pending" }, "executor")).toBe(false);
    expect(isEligibleDeletionExecutor({ ...approvedRequest, reviewed_by: null }, "executor")).toBe(false);
  });
});
