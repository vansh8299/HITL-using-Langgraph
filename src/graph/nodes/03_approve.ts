// role -> pause the graph to ask the user/human -> Approve these steps ?
// true, false
// write {approved} state

import { State } from "../types";

// per run helper passed by langgraph in the node context
// interrupt({steps}) -> pauses
// {threadID, steps} -> send back to UI
// post api call to approve endpoint
// backend -> resume -> new Command

export async function approveNode(
  state: State,
  context: any,
): Promise<Partial<State>> {
  console.log("[APPROVE_NODE] Starting approve node");
  console.log("[APPROVE_NODE] Current status:", state.status);
  
  if (state.status === "cancelled") {
    console.log("[APPROVE_NODE] Status is cancelled, returning empty");
    return {};
  }

  const steps = state.steps || [];
  console.log("[APPROVE_NODE] Steps to approve:", steps);

  if (steps.length === 0) {
    console.log("[APPROVE_NODE] No steps found, auto-approving");
    return {
      approved: true,
      message: "No steps to approve; proceding->",
    };
  }

  console.log("[APPROVE_NODE] Calling interrupt to wait for user decision...");
  const interrupt = context?.interrupt as (
    payload: unknown,
  ) => Promise<unknown>;

  const decision = await interrupt({
    type: "approval_request",
    steps,
  });

  console.log("[APPROVE_NODE] Interrupt returned, decision:", decision);
  let approved: boolean;

  if (
    decision &&
    typeof decision === "object" &&
    "approve" in (decision as any)
  ) {
    approved = !!(decision as any).approve;
  } else {
    approved = !!decision;
  }
  
  console.log("[APPROVE_NODE] Approved status:", approved);
  return { approved };
}
