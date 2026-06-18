import { Router } from "express";
import z from "zod";
import { resumeAgentRun, startAgentRun } from "../graph/graph";

const router = Router();

const StartSchema = z.object({
  input: z.string().min(1, "Input is needed"),
});

const ApproveSchema = z.object({
  threadId: z.string().min(1, "threadId is required"),
  approve: z.boolean(),
});

router.post("/", async (req, res) => {
  console.log("[AGENT_START] Received POST /agent request");
  console.log("[AGENT_START] Request body:", req.body);
  
  const parsed = StartSchema.safeParse(req.body);
  if (!parsed.success) {
    console.error("[AGENT_START] Validation failed:", parsed.error);
    return res.status(400).json({
      status: "error",
      error: "Error while parsing input",
    });
  }
  
  console.log("[AGENT_START] Input validated:", parsed.data.input);
  
  try {
    console.log("[AGENT_START] Starting agent run...");
    const result = await startAgentRun(parsed.data.input);
    console.log("[AGENT_START] Agent run completed:", JSON.stringify(result).substring(0, 200));

    if ("final" in result) {
      console.log("[AGENT_START] Returning final result");
      return res.json({
        status: "ok",
        data: {
          kind: "final",
          final: result.final,
        },
      });
    }

    if ("interrupt" in result) {
      console.log("[AGENT_START] Returning interrupt with threadId:", result.interrupt.threadId);
      return res.json({
        status: "ok",
        data: {
          kind: "needs_approval",
          interrupt: {
            threadId: result.interrupt.threadId,
            steps: result.interrupt.steps,
            prompt: "Approve the generated plan to execute or reject to cancel",
          },
        },
      });
    }

    console.error("[AGENT_START] Unexpected result format");
    return res.status(500).json({
      status: "error",
      error: "Some error occured",
    });
  } catch (e) {
    console.error("[AGENT_START] Exception caught:", e);
    return res.status(500).json({
      status: "error",
      error: "Some error occured",
    });
  }
});

router.post("/approve", async (req, res) => {
  console.log("[AGENT_APPROVE] Received POST /agent/approve request");
  console.log("[AGENT_APPROVE] Request body:", req.body);
  
  const parsed = ApproveSchema.safeParse(req.body);
  if (!parsed.success) {
    console.error("[AGENT_APPROVE] Validation failed:", parsed.error);
    return res.status(400).json({
      status: "error",
      error: "Error while parsing input",
    });
  }
  
  try {
    const { threadId, approve } = parsed.data;
    console.log("[AGENT_APPROVE] Resuming agent with threadId:", threadId, "approve:", approve);
    const final = await resumeAgentRun({ threadId, approve });
    console.log("[AGENT_APPROVE] Agent resumed successfully");
    return res.json({ status: "ok", data: { kind: "final", final } });
  } catch (e) {
    console.error("[AGENT_APPROVE] Exception caught:", e);
    return res.status(500).json({
      status: "error",
      error: "Some error occured",
    });
  }
});

export default router;
