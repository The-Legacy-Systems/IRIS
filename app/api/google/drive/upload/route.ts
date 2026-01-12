import { NextResponse } from "next/server";
import { google } from "googleapis";
import {
  getAuthedClientForEmail,
  requireUserEmailFromCookie,
  mapGoogleError,
} from "@/app/api/google/utils/auth";
import { Readable } from "stream";

export async function POST(req: Request) {
  try {
    const email = await requireUserEmailFromCookie();
    const oauth2 = await getAuthedClientForEmail(email);
    const drive = google.drive({ version: "v3", auth: oauth2 });

    // ✅ IMPORTANT: multipart parsing
    const formData = await req.formData();
    const files = formData.getAll("files") as File[];
    const parentId = formData.get("parentId") as string | null;

    if (!files || files.length === 0) {
      return NextResponse.json(
        { success: false, message: "No files uploaded" },
        { status: 400 }
      );
    }

    const uploadedFiles = [];

    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer());

      const response = await drive.files.create({
        requestBody: {
          name: file.name,
          parents: parentId ? [parentId] : undefined,
        },
        media: {
          mimeType: file.type || "application/octet-stream",
          body: Readable.from(buffer),
        },
        fields: "id,name,mimeType,modifiedTime,size",
      });

      uploadedFiles.push({
        id: response.data.id,
        name: response.data.name,
        type: response.data.mimeType?.includes("folder")
          ? "folder"
          : response.data.mimeType?.split("/")[0] || "file",
        size: response.data.size || "-",
        modified: response.data.modifiedTime || "-",
      });
    }

    return NextResponse.json({
      success: true,
      files: uploadedFiles,
    });
  } catch (e: any) {
    const err = mapGoogleError(e);
    console.error("[Drive Upload Error]", err);
    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status || 500 }
    );
  }
}
