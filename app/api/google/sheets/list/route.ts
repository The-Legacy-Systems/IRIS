import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { supabase } from "../../../../lib/supabaseClient";
import {
  getAuthedClientForEmail,
  mapGoogleError,
  requireUserEmailFromCookie,
} from "@/app/api/google/utils/auth";

export async function GET(req: NextRequest) {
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

    const oauth2 = await getAuthedClientForEmail(email);
    const drive = google.drive({ version: "v3", auth: oauth2 });

    const { data: driveData } = await drive.files.list({
      q: "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false",
      fields: "files(id, name, mimeType, modifiedTime, webViewLink)",
      orderBy: "modifiedTime desc",
      pageSize: 20,
    });

    return NextResponse.json({
      success: true,
      files: driveData.files || [],
    });
  } catch (e: any) {
    const err = mapGoogleError(e);
    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status || 500 }
    );
  }
}
