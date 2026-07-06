import { NextResponse } from "next/server";
import { Readable } from "stream";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getDriveClient } from "@/lib/drive/client";

interface RouteParams {
  params: Promise<{ photoId: string }>;
}

/**
 * Public-facing download endpoint. Keeping this behind our own domain
 * (rather than linking straight to Drive) means: the Drive folder never
 * has to be shared publicly, every download is counted server-side exactly
 * once, and a visitor gets the file under its real filename regardless of
 * Drive's own content-disposition behavior.
 */
export async function GET(_request: Request, { params }: RouteParams) {
  const { photoId } = await params;
  const supabase = await createClient();

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(photoId);

  const query = supabase
    .from("photos")
    .select("id, event_id, drive_file_id, filename, is_published, events!inner(status)");

  const { data: photo, error } = isUuid
    ? await query.eq("id", photoId).single()
    : await query.eq("drive_file_id", photoId).single();

  if (error || !photo) {
    return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  }

  const eventPublished = (photo as any).events?.status === "published";
  if (!photo.is_published || !eventPublished) {
    return NextResponse.json({ error: "Photo not available" }, { status: 404 });
  }

  try {
    const drive = getDriveClient();
    const fileRes = await drive.files.get(
      { fileId: photo.drive_file_id, alt: "media" },
      { responseType: "stream" }
    );

    const nodeStream = fileRes.data as Readable;
    const webStream = new ReadableStream({
      start(controller) {
        nodeStream.on("data", (chunk) => controller.enqueue(chunk));
        nodeStream.on("end", () => controller.close());
        nodeStream.on("error", (err) => controller.error(err));
      },
      cancel() {
        nodeStream.destroy();
      },
    });

    const admin = createAdminClient();
    await Promise.all([
      admin.rpc("increment_photo_downloads" as any, { p_photo_id: photo.id, p_count: 1 } as any),
      admin.rpc("increment_event_downloads" as any, { p_event_id: photo.event_id, p_count: 1 } as any),
    ]);

    const cleanFilename = photo.filename.split("/").pop() || photo.filename;

    return new NextResponse(webStream, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${cleanFilename}"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Download failed" },
      { status: 502 }
    );
  }
}
