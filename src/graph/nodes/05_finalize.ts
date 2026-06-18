import { State } from "../types";

export async function finalizeNode(state: State): Promise<Partial<State>> {
  console.log("[FINALIZE_NODE] Starting finalize node");
  console.log("[FINALIZE_NODE] Current status:", state.status);
  console.log("[FINALIZE_NODE] Approved:", state.approved);
  console.log("[FINALIZE_NODE] Results count:", state.results?.length ?? 0);
  console.log("[FINALIZE_NODE] Steps count:", state.steps?.length ?? 0);
  
  const approved = state.approved ?? false;
  const results = state.results ?? [];
  const steps = state.steps ?? [];
  const currentStatus = state.status;

  let status: State["status"];

  if (currentStatus === "cancelled" || approved === false) {
    status = "cancelled";
  } else {
    status = "done";
  }

  let message: string;

  if (status === "cancelled") {
    message =
      state.message ??
      (steps.length
        ? "User rejected the plan. Nothing executed"
        : "Cancelled before planning");
  } else {
    message =
      state.message ??
      (results.length
        ? `Completed ${results.length} steps`
        : steps.length
          ? "Plan is approved. No execution notes were generated"
          : "Finished");
  }

  console.log("[FINALIZE_NODE] Final status:", status);
  console.log("[FINALIZE_NODE] Final message:", message);

  return {
    status,
    message,
    steps,
    results,
  };
}
