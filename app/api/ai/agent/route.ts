// src/app/api/ai/agent/route.ts
import { NextResponse } from "next/server";
import { handleAgentTask } from "./controller";
import { apiResponse } from "@/app/api/utils/apiResponse";
import { SmartAIService } from "./services/SmartAIService";


export async function POST(req: Request) {
  console.log("\n\n===============================");
  console.log("🚀 [API /ai/agent] Incoming Request...");
  console.log("===============================");

  try {
    const body = await req.json();
    const { userId, prompt, context, mode, sessionId, decision } = body;

    console.log("📥 Raw Request Body:", JSON.stringify(body, null, 2));

    // ------------------------
    // Step 1: Validation
    // ------------------------
    if (!userId || (!prompt && !decision)) {
      console.warn("⚠️ Missing userId or prompt/decision.");
      return NextResponse.json(
        apiResponse({
          data: null,
          error: "Missing userId or prompt/decision",
          message: "Invalid input for AI agent.",
          success: false,
        }),
        { status: 400 }
      );
    }

    // ------------------------
    // Step 2: If decision exists, execute it directly
    // ------------------------
    if (decision) {
      console.log("🧩 Executing AI decision directly...");
      const result = await SmartAIService.executeDecision(userId, decision);

      return NextResponse.json(
        apiResponse({
          data: result,
          success: true,
          message: "Decision executed successfully",
          error: null,
        })
      );
    }

    // ------------------------
    // Step 3: If prompt exists, route through controller
    // ------------------------
    console.log("🧭 Calling handleAgentTask() for prompt processing...");
    const result = await handleAgentTask({
      context,
      userId,
      prompt,
      mode: mode || "text",
      sessionId,
    });

    console.log("📤 [handleAgentTask()] returned:", result);

    return NextResponse.json(
      apiResponse({
        data: result,
        success: result.success,
        message: result.success
          ? `AI agent response generated successfully (${mode || "text"} mode).`
          : result.reply || "Agent failed to generate response.",
        error: result.success ? null : "Agent processing failed",
      })
    );
  } catch (err: any) {
    console.error("❌ [API /ai/agent] Error occurred:", err);

    return NextResponse.json(
      apiResponse({
        data: null,
        success: false,
        message: "AI agent failed to process the request.",
        error: err.message || "Internal agent error",
      }),
      { status: 500 }
    );
  } finally {
    console.log("🏁 [API /ai/agent] Request completed.");
    console.log("===============================\n\n");
  }
}
