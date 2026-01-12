import { NextResponse } from "next/server";
import { handleAgentTask } from "@/app/api/ai/agent/controller";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const result = await handleAgentTask(body);

    return NextResponse.json(result);
  } catch (err: any) {
    console.error("[AI SMART ROUTE ERROR]", err);

    return NextResponse.json(
      {
        success: false,
        message: err.message || "Internal Server Error",
      },
      { status: 500 }
    );
  }
}
