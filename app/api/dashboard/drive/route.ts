import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDriveFiles, uploadDriveFile } from "@/app/api/ai/handlers/google";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const irisUserCookie = cookieStore.get("iris-user");

    if (!irisUserCookie)
      return NextResponse.json({ success: false, message: "User not logged in." });

    const user = JSON.parse(irisUserCookie.value);
    const userId = user?.id;

    if (!userId)
      return NextResponse.json({ success: false, message: "Invalid user session." });

   
    const result = await getDriveFiles(userId);

    if (!result.success)
      return NextResponse.json({
        success: false,
        message: result.message,
        error: (result as any).error || "DRIVE_FETCH_ERROR",
      });

    return NextResponse.json({
      success: true,
      message: result.message,
      data: result.data || [],
    });
  } catch (error: any) {
    console.error("[Drive GET Error]", error);
    return NextResponse.json({
      success: false,
      message: "Unexpected error while fetching Google Drive data.",
      error: error.message || "UNKNOWN_ERROR",
    });
  }
}

export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const irisUserCookie = cookieStore.get("iris-user");

    if (!irisUserCookie)
      return NextResponse.json({ success: false, message: "User not logged in." });

    const user = JSON.parse(irisUserCookie.value);
    const userId = user?.id; 

    const { name, mimeType, content } = await req.json();
    if (!name || !mimeType || !content)
      return NextResponse.json({ success: false, message: "Missing file data." });

  
    const result = await uploadDriveFile(userId, name, mimeType, content);

    if (!result.success)
      return NextResponse.json({
        success: false,
        message: result.message,
        error: (result as any).error || "UPLOAD_FAILED",
      });

    return NextResponse.json({
      success: true,
      message: result.message,
      data: result.data || null,
    });
  } catch (error: any) {
    console.error("[Drive POST Error]", error);
    return NextResponse.json({
      success: false,
      message: "Error uploading file to Google Drive.",
      error: error.message || "UNKNOWN_ERROR",
    });
  }
}
