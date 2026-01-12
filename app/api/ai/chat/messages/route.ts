import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/app/api/utils/supabaseAdmin";
import { apiResponse } from "@/app/api/utils/apiResponse";
import { handleAgentTask } from "@/app/api/ai/agent/controller";
import { getUserIdFromCookies } from "@/app/api/utils/getUserIdFromCookies";
import { validate as uuidValidate } from "uuid";
import { cookies } from "next/headers";


export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { session_id, type, content, context } = body;

  
    const user_id = await getUserIdFromCookies();
    console.log("the user id is ",user_id);


    if (
      !session_id ||
      session_id === "undefined" ||
      !uuidValidate(session_id) ||
      !type ||
      !content
    ) {
      return NextResponse.json(
        apiResponse({
          data: null,
          error: "Invalid input",
          message: "Valid session_id, type and content are required",
          success: false,
        }),
        { status: 400 }
      );
    }

  
    const { error: userMsgError } = await supabaseAdmin
      .from("chat_messages")
      .insert([
        {
          session_id,
          user_id,
          type: "user",
          content,
        },
      ]);

    if (userMsgError) {
      throw new Error(userMsgError.message);
    }


    const agentResult = await handleAgentTask({
      userId: user_id,
      prompt: content,
      context,
      mode: "text",
      sessionId: session_id,
    });

    const { data: userData, error: userError } = await supabaseAdmin.from('google_users').select('*').eq('id', user_id).order('updated_at', { ascending: false });
    
    if (userError || !userData || userData.length === 0) {
        return NextResponse.json(apiResponse({
            data: null,
            error: userError?.message || 'User not found',
            message: 'Failed to fetch user data',
            success: false,
        }));
    }

    const userEmail = userData[0].email;



    const { error: aiMsgError } = await supabaseAdmin
      .from("chat_messages")
      .insert([
        {
          session_id,
          user_id:user_id,
          type: "ai",
          content: agentResult.reply,
        },
      ]);

    if (aiMsgError) {
      throw new Error(aiMsgError.message);
    }

 
    await supabaseAdmin
      .from("chat_sessions")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", session_id);

  
    return NextResponse.json(
      apiResponse({
        data: {
          reply: agentResult.reply,
          handledBy: agentResult.handledBy,
        },
        error: null,
        message: "AI response generated successfully",
        success: true,
      })
    );
  } catch (err: unknown) {
    console.error("[CHAT MESSAGE POST ERROR]", err);

    return NextResponse.json(
      apiResponse({
        data: null,
        error: err instanceof Error ? err.message : "Unexpected error",
        message: "Failed to process chat message",
        success: false,
      }),
      { status: 500 }
    );
  }
}


export async function GET(req: Request) {
  try {
    console.log(req)
    const { searchParams } = new URL(req.url);
    const session_id = searchParams.get("session_id");

    const user_id = await getUserIdFromCookies();

  
    if (
      !session_id ||
      session_id === "undefined" ||
      !uuidValidate(session_id)
    ) {
      return NextResponse.json(
        apiResponse({
          data: null,
          error: "Invalid session_id",
          message: "Valid session_id is required",
          success: false,
        }),
        { status: 400 }
      );
    }

     

    const { data, error } = await supabaseAdmin
      .from("chat_messages")
      .select("*")
      .eq("session_id", session_id)
      .eq("user_id", user_id) 
      .order("timestamp", { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return NextResponse.json(
      apiResponse({
        data,
        error: null,
        message: "Messages fetched successfully",
        success: true,
      })
    );
  } catch (err: unknown) {
    console.error("[CHAT MESSAGE GET ERROR]", err);

    return NextResponse.json(
      apiResponse({
        data: null,
        error: err instanceof Error ? err.message : "Unexpected error",
        message: "Failed to fetch messages",
        success: false,
      }),
      { status: 500 }
    );
  }
}
