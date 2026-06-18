// define and compile the langgraph workflow
// startAgentRun
// resumeAgentRun

import {
  Annotation,
  Command,
  END,
  MemorySaver,
  START,
  StateGraph,
} from "@langchain/langgraph";
import { ExexcutionStatus, makeIntialState, State } from "./types";
import { ValidateNode } from "./nodes/01_validate";
import { PlanNode } from "./nodes/02_plan";
import { approveNode } from "./nodes/03_approve";
import { executeNode } from "./nodes/04_execute";
import { finalizeNode } from "./nodes/05_finalize";

const StateAnn = Annotation.Root({
  input: Annotation<string>,
  steps: Annotation<string[] | undefined>,
  approved: Annotation<boolean | undefined>,
  results: Annotation<Array<{ step: string; note: string }> | undefined>,
  status: Annotation<"planned" | "done" | "cancelled" | undefined>,
  message: Annotation<string | undefined>,
});

const builder = new StateGraph(StateAnn)
  .addNode("validate", ValidateNode)
  .addNode("plan", PlanNode)
  .addNode("approve", approveNode)
  .addNode("execute", executeNode)
  .addNode("finalize", finalizeNode);

builder.addEdge(START, "validate");
builder.addEdge("validate", "plan");
builder.addEdge("plan", "approve");

// condional

builder.addConditionalEdges("approve", (s: typeof StateAnn.State) => {
  return s.approved ? "execute" : "finalize";
});

builder.addEdge("execute", "finalize");
builder.addEdge("finalize", END);

const checkPointer = new MemorySaver();
const graph = builder.compile({
  checkpointer: checkPointer,
});

function createThreadId() {
  return `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function startAgentRun(
  input: string,
): Promise<
  { interrupt: { threadId: string; steps: string[] } } | { final: State }
> {
  const threadId = createThreadId();
  console.log("[GRAPH] startAgentRun initiated with threadId:", threadId);
  console.log("[GRAPH] Input:", input);

  const config = { configurable: { thread_id: threadId } };

  try {
    console.log("[GRAPH] Invoking graph...");
    const result: any = await graph.invoke(makeIntialState(input), config);
    console.log("[GRAPH] Graph invocation completed");
    console.log("[GRAPH] Result keys:", Object.keys(result));

    if (result && result.__interrupt__) {
      console.log("[GRAPH] Interrupt detected");
      const first = Array.isArray(result.__interrupt__)
        ? result.__interrupt__[0]
        : result.__interrupt__;

      const steps = (first?.value?.steps as string[]) ?? [];
      console.log("[GRAPH] Steps to approve:", steps);

      return {
        interrupt: {
          threadId,
          steps,
        },
      };
    }

    console.log("[GRAPH] No interrupt, returning final result");
    return {
      final: result as State,
    };
  } catch (error) {
    console.error("[GRAPH] startAgentRun error:", error);
    throw error;
  }
}

export async function resumeAgentRun(args: {
  threadId: string;
  approve: boolean;
}): Promise<State> {
  const { threadId, approve } = args;
  console.log("[GRAPH] resumeAgentRun called with threadId:", threadId, "approve:", approve);
  
  const config = { configurable: { thread_id: threadId } };

  try {
    console.log("[GRAPH] Invoking graph with resume command...");
    const finalState = (await graph.invoke(
      new Command({ resume: { approve } }),
      config,
    )) as State;
    console.log("[GRAPH] Graph resumed successfully");
    return finalState;
  } catch (error) {
    console.error("[GRAPH] resumeAgentRun error:", error);
    throw error;
  }
}

// reference - https://docs.langchain.com/oss/javascript/langgraph/interrupts

// reference - https://docs.langchain.com/oss/javascript/langgraph/graph-api#command
