import type { State } from "../types";

export async function ValidateNode(state: State): Promise<Partial<State>> {
  console.log("[VALIDATE_NODE] Starting validation node");
  console.log("[VALIDATE_NODE] Input:", state.input);
  
  const raw = state.input ?? "";
  const trimInput = raw.trim();

  if (trimInput.length === 0) {
    console.log("[VALIDATE_NODE] Validation failed: input is empty");
    return {
      status: "cancelled",
      message: "Input is empty. Please provide a proper task to start",
    };
  }

  const MAX = 300;
  const safeInput =
    trimInput.length > MAX ? trimInput.slice(0, MAX) + "..." : trimInput;

  console.log("[VALIDATE_NODE] Validation passed. Safe input:", safeInput);
  return {
    input: safeInput,
  };
}
