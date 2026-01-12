import { NextResponse } from "next/server";
import { getGmailClient } from "../client";
import { getUserIdFromCookies } from "@/app/api/utils/getUserIdFromCookies";

function decodeBase64(data?: string) {
  if (!data) return "";
  return Buffer.from(data, "base64").toString("utf-8");
}

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    // 🔐 TODO: real userId from session / cookie
    const userId=await getUserIdFromCookies();

    const gmail = await getGmailClient(userId);

    const res = await gmail.users.messages.get({
      userId: "me",
      id,
      format: "full",
    });

    const payload = res.data.payload;
    const headers = payload?.headers || [];

    const getHeader = (name: string) =>
      headers.find(h => h.name === name)?.value || "";

    const bodyPart =
      payload?.parts?.find(p => p.mimeType === "text/plain") ||
      payload?.parts?.find(p => p.mimeType === "text/html");

    const body = decodeBase64(bodyPart?.body?.data ?? undefined);

    return NextResponse.json({
      id,
      from: getHeader("From"),
      to: getHeader("To"),
      subject: getHeader("Subject"),
      time: getHeader("Date"),
      body,
      unread: !res.data.labelIds?.includes("READ"),
      starred: res.data.labelIds?.includes("STARRED"),
    });

  } catch (err: any) {
    console.error("Gmail GET error", err);
    return NextResponse.json(
      { message: err.message || "Failed to load email" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    const userId = "USER_ID_FROM_SESSION";
    const gmail = await getGmailClient(userId);

    await gmail.users.messages.modify({
      userId: "me",
      id,
      requestBody: {
        removeLabelIds: body.unread ? ["READ"] : [],
        addLabelIds: body.unread ? [] : ["READ"],
      },
    });

    return NextResponse.json({ success: true });

  } catch (err: any) {
    console.error("Gmail PATCH error", err);
    return NextResponse.json(
      { message: "Failed to update read status" },
      { status: 500 }
    );
  }
}


export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    const userId = "USER_ID_FROM_SESSION";
    const gmail = await getGmailClient(userId);

    await gmail.users.messages.delete({
      userId: "me",
      id,
    });

    return NextResponse.json({ success: true });

  } catch (err: any) {
    console.error("Gmail DELETE error", err);
    return NextResponse.json(
      { message: "Failed to delete email" },
      { status: 500 }
    );
  }
}
