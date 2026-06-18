import z from "zod";

import { ChatGoogle } from "@langchain/google";
import { env } from "../../utils/env";
import type { State } from "../types";

const PlanSchema = z.object({
  steps: z
    .array(z.string().min(3, "Keep each step a short sentence"))
    .max(150, "Keep each step concise")
    .min(1)
    .max(10),
});

type Plan = z.infer<typeof PlanSchema>;

function makeModel() {
  return new ChatGoogle({
    apiKey: env.GOOGLE_API_KEY,
    model: env.GEMINI_MODEL,
    temperature: 0.2,
  });
}

const SYSTEM = [
  "You are a helpful planner.",
  "Return only JSON that matches the schema.",
  "Keep steps concrete, actionable and beginner friendly",
].join("\n");

function userPrompt(input: string) {
  return [
    `user goal: ${input}`,
    "Draft a small plan with 3-5 steps",
    "- Each step is a short sentence",
  ].join("\n");
}

function takeFirstN(arr: string[], n = 5): string[] {
  return Array.isArray(arr) ? arr.slice(0, Math.max(0, n)) : [];
}

export async function PlanNode(state: State): Promise<Partial<State>> {
  console.log("[PLAN_NODE] Starting plan node");
  console.log("[PLAN_NODE] Current status:", state.status);
  
  if (state.status === "cancelled") {
    console.log("[PLAN_NODE] Status is cancelled, returning empty");
    return {};
  }

  console.log("[PLAN_NODE] Creating model...");
  const model = makeModel();

  const structured = model.withStructuredOutput(PlanSchema);

  console.log("[PLAN_NODE] Invoking model with input:", state.input);
  const plan = await structured.invoke([
    {
      role: "system",
      content: SYSTEM,
    },
    {
      role: "human",
      content: userPrompt(state.input),
    },
  ]);

  const steps = takeFirstN(plan.steps, 5);

  return { steps, status: "planned" };
}
