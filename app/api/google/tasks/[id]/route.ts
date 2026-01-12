import { NextRequest,NextResponse } from "next/server";
import { updateTask, deleteTask } from "@/app/api/google/tasks/handlers";
import { requireUserEmailFromCookie } from "@/app/api/google/utils/auth";
import { supabase } from "@/app/lib/supabaseClient";

// For PUT /api/tasks/:id
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
     const userId = req.nextUrl.searchParams.get("userId") || undefined;
            
                let email = "";
            
                if (!userId) {
                  email = await requireUserEmailFromCookie();
                } else {
                  const { data, error } = await supabase
                    .from("google_users")
                    .select("email")
                    .eq("id", userId)
                    .limit(1)
                    .single();
            
                  if (error) throw new Error(error.message);
                  if (!data?.email) throw new Error("No email found for this userId.");
            
                  email = data.email;
                }
    const { id } = await params;
    const body = await req.json();

    const result = await updateTask(email, id, body); 

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (err: any) {
    console.error("❌ Tasks PUT Error:", err);
    return NextResponse.json(
      { success: false, message: err.message || "Unable to update task" },
      { status: 500 }
    );
  }
}

// For DELETE /api/tasks/:id
export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const email = await requireUserEmailFromCookie();
    const { id } = await params;

    const result = await deleteTask(email, id); // implement delete in handlers

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (err: any) {
    console.error("❌ Tasks DELETE Error:", err);
    return NextResponse.json(
      { success: false, message: err.message || "Unable to delete task" },
      { status: 500 }
    );
  }
}
