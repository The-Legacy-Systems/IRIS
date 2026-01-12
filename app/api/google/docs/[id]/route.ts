import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import {
  getAuthedClientForEmail,
  mapGoogleError,
  requireUserEmailFromCookie,
} from '@/app/api/google/utils/auth';
import { sendNotification } from '../../../../lib/notify';

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;          // ✅ params.id se id le lo
    const documentId = id;                // optional: backend me internal use ke liye
    const email = await requireUserEmailFromCookie();

    if (!documentId) {
      return NextResponse.json(
        { success: false, message: "Missing documentId in URL" },
        { status: 400 }
      );
    }

    const oauth2 = await getAuthedClientForEmail(email);
    const drive = google.drive({ version: "v3", auth: oauth2 });

    // File exist check
    await drive.files.get({ fileId: documentId });

    // Delete the file
    await drive.files.delete({ fileId: documentId });

    // Notify
    await sendNotification({
      user_email: email,
      title: "Google Document Deleted",
      message: `Document with ID ${documentId} was deleted successfully.`,
      source: "google",
      priority: "info",
      meta: { documentId },
    });

    return NextResponse.json({ success: true, message: "Document deleted" });
  } catch (err: any) {
    const error = mapGoogleError(err);
    console.error("❌ google_docs_delete error:", error);

    try {
      const email = await requireUserEmailFromCookie();
      await sendNotification({
        user_email: email,
        title: "Google Docs Delete Failed",
        message: error.message,
        source: "google",
        priority: "warning",
      });
    } catch (notifyErr) {
      console.warn("⚠️ Notification failed (ignored):", notifyErr);
    }

    return NextResponse.json(
      { success: false, message: error.message },
      { status: error.status || 500 }
    );
  }
}
