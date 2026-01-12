import { NextResponse } from "next/server";
import {
  sendEmail,
  replyToEmail,
  searchEmails,
  modifyEmail,
  deleteEmail,
  listEmails,
} from "./index";

export async function POST(req: Request) {
  try {
    const { action, payload } = await req.json();

    if ( !action) {
      return NextResponse.json(
        { success: false, message: "userId and action are required" },
        { status: 400 }
      );
    }

    const actions: Record<string, Function> = {
      send: sendEmail,
      reply: replyToEmail,
      search: searchEmails,
      modify: modifyEmail,
      delete: deleteEmail,
      list: listEmails, 
    };

    if (!actions[action]) {
      return NextResponse.json(
        { success: false, message: "Invalid action" },
        { status: 400 }
      );
    }

    const result = payload
      ? await actions[action]( ...Object.values(payload))
      : await actions[action]();

    return NextResponse.json(result);
  } catch (err: any) {
    console.error("[GMAIL API ERROR]", err);
    return NextResponse.json(
      { success: false, message: err.message },
      { status: 500 }
    );
  }
}
