import { NextResponse } from "next/server";
import { listTasks , createTask } from "@/app/api/google/tasks/handlers";
import { requireUserEmailFromCookie } from "@/app/api/google/utils/auth";

export async function GET() {
  try {
    const email = await requireUserEmailFromCookie();

    const result = await listTasks(email);

    return NextResponse.json({
      success: true,
      data: {
        tasks: result.tasks, // ✅ UI compatible
      },
    });
  } catch (err: any) {
    console.error("❌ Tasks API Error:", err);

    return NextResponse.json(
      {
        success: false,
        message: err.message || "Unable to load tasks",
        data: {
          tasks: [],
        },
      },
      { status: 500 }
    );
  }
}


export async function POST(req: Request) {
  try {
    const email = await requireUserEmailFromCookie();
    const body = await req.json();

    const title = body.text || body.title; // tumhare frontend se text aa raha hoga
    const result = await createTask(email, title);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (err: any) {
    console.error("❌ Tasks POST Error:", err);
    return NextResponse.json(
      {
        success: false,
        message: err.message || "Unable to create task",
      },
      { status: 500 }
    );
  }
}
