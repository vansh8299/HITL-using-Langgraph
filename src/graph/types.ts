// define the state that flows through the graph
// GRAPH = STATE + NODES + EDGES
// STATE is a bag of fields that every node can read/update

import z from "zod";

// planned -> plan is ready but not yet executed
// done -> tasj is already executed and final result prepared
// cancelled -> in this case user rejected the flow, we stop gracefully

// reference - https://docs.langchain.com/oss/javascript/langgraph/overview#langgraph-overview

export const ExexcutionStatus = z.enum(["planned", "done", "cancelled"]);

export type ExexcutionStatus = z.infer<typeof ExexcutionStatus>;

// step result
// each executed step can produce a short and human readable outcome

export const StepResult = z.object({
  step: z.string(),
  note: z.string(),
});

// state -> zod schema

export const StateSchema = z.object({
  input: z.string().min(5, "input is required"),
  steps: z.array(z.string()).optional(),
  approved: z.boolean().optional(),
  results: z.array(StepResult).optional(),
  status: ExexcutionStatus.optional(),
  message: z.string().optional(),
});

export type State = z.infer<typeof StateSchema>;

// inital state helper

export function makeIntialState(input: string): State {
  return {
    input,
    status: "planned",
  };
}
