import { NextResponse } from "next/server";
import { google } from "googleapis";
import {
  getAuthedClientForEmail,
  mapGoogleError,
  requireUserEmailFromCookie,
} from "@/app/api/google/utils/auth";

export async function DELETE(req: Request) {
  try {
    // Extract file ID from the URL dynamically
    const url = new URL(req.url);
    const parts = url.pathname.split("/");
    const fileId = parts[parts.length - 1]; // last part = [id]

    if (!fileId) {
      return NextResponse.json(
        { success: false, message: "File ID is required in URL" },
        { status: 400 }
      );
    }

    // Get signed-in user email
    const email = await requireUserEmailFromCookie();
    if (!email) throw new Error("Not signed in.");

    const auth = await getAuthedClientForEmail(email);
    const drive = google.drive({ version: "v3", auth });

    // Delete the file
    await drive.files.delete({ fileId });

    return NextResponse.json({
      success: true,
      message: "Google Sheet / file deleted successfully",
      fileId,
    });
  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error("google_sheets_delete error:", err);
    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status || 500 }
    );
  }
}
