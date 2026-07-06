import { getDriveClient } from "@/lib/drive/client";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/services/activity-logs.service";
import { slugify } from "@/lib/utils";

const IMAGE_FIELDS =
  "id, name, mimeType, size, imageMediaMetadata, thumbnailLink, createdTime, modifiedTime, md5Checksum";

export interface DriveImageFile {
  id: string;
  name: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  cameraMake: string | null;
  cameraModel: string | null;
  takenAt: string | null;
  thumbnailLink: string | null;
  md5Checksum: string | null;
  exif: Record<string, unknown> | null;
  subfolderPath: string | null;  // e.g. "Subfolder1/Subfolder2" or null for root
}

export interface FolderValidationResult {
  valid: boolean;
  folderName?: string;
  imageCount?: number;
  error?: string;
}

/** Confirms the service account can see the folder and that it contains images. */
export async function validateDriveFolder(folderId: string): Promise<FolderValidationResult> {
  try {
    const drive = getDriveClient();

    const folder = await drive.files.get({
      fileId: folderId,
      fields: "id, name, mimeType",
    });

    if (folder.data.mimeType !== "application/vnd.google-apps.folder") {
      return { valid: false, error: "That ID is not a folder" };
    }

    const files = await drive.files.list({
      q: `'${folderId}' in parents and mimeType contains 'image/' and trashed = false`,
      fields: "files(id)",
      pageSize: 1,
    });

    return {
      valid: true,
      folderName: folder.data.name ?? undefined,
      imageCount: files.data.files?.length ?? 0,
    };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Could not access that folder",
    };
  }
}

function parseExifDate(exifDate: string | null | undefined): string | null {
  if (!exifDate) return null;
  // EXIF format is typically "YYYY:MM:DD HH:MM:SS" (e.g. "2026:02:12 16:43:14")
  if (/^\d{4}:\d{2}:\d{2} \d{2}:\d{2}:\d{2}/.test(exifDate)) {
    const parts = exifDate.split(" ");
    const datePart = (parts[0] ?? "").replace(/:/g, "-");
    const timePart = parts[1] || "00:00:00";
    return `${datePart}T${timePart}`;
  }
  return exifDate;
}

/** Lists every (non-trashed) image file directly inside a Drive folder, paginating as needed. */
export async function listImagesInFolder(folderId: string): Promise<DriveImageFile[]> {
  const drive = getDriveClient();
  const results: DriveImageFile[] = [];
  let pageToken: string | undefined;

  do {
    const res = await drive.files.list({
      q: `'${folderId}' in parents and mimeType contains 'image/' and trashed = false`,
      fields: `nextPageToken, files(${IMAGE_FIELDS})`,
      pageSize: 200,
      pageToken,
    });

    for (const file of res.data.files ?? []) {
      if (!file.id || !file.name) continue;
      results.push({
        id: file.id,
        name: file.name,
        sizeBytes: Number(file.size ?? 0),
        width: file.imageMediaMetadata?.width ?? null,
        height: file.imageMediaMetadata?.height ?? null,
        cameraMake: file.imageMediaMetadata?.cameraMake ?? null,
        cameraModel: file.imageMediaMetadata?.cameraModel ?? null,
        takenAt: parseExifDate(file.imageMediaMetadata?.time) ?? file.createdTime ?? null,
        thumbnailLink: file.thumbnailLink ?? null,
        md5Checksum: file.md5Checksum ?? null,
        exif: file.imageMediaMetadata ? { ...file.imageMediaMetadata } : null,
        subfolderPath: null,
      });
    }

    pageToken = res.data.nextPageToken ?? undefined;
  } while (pageToken);

  return results;
}

/** Lists every image inside a Drive folder AND all subfolders recursively. */
export async function listImagesRecursively(
  folderId: string,
  currentPath: string = ""
): Promise<DriveImageFile[]> {
  const drive = getDriveClient();
  const results: DriveImageFile[] = [];
  let pageToken: string | undefined;

  do {
    const res = await drive.files.list({
      q: `'${folderId}' in parents and trashed = false`,
      fields: `nextPageToken, files(${IMAGE_FIELDS}, mimeType)`,
      pageSize: 200,
      pageToken,
    });

    const subfolders: { id: string; name: string }[] = [];

    for (const file of res.data.files ?? []) {
      if (!file.id || !file.name) continue;

      if (file.mimeType === "application/vnd.google-apps.folder") {
        subfolders.push({ id: file.id, name: file.name });
      } else if (file.mimeType?.startsWith("image/")) {
        results.push({
          id: file.id,
          name: file.name,
          sizeBytes: Number(file.size ?? 0),
          width: file.imageMediaMetadata?.width ?? null,
          height: file.imageMediaMetadata?.height ?? null,
          cameraMake: file.imageMediaMetadata?.cameraMake ?? null,
          cameraModel: file.imageMediaMetadata?.cameraModel ?? null,
          takenAt: parseExifDate(file.imageMediaMetadata?.time) ?? file.createdTime ?? null,
          thumbnailLink: file.thumbnailLink ?? null,
          md5Checksum: file.md5Checksum ?? null,
          exif: file.imageMediaMetadata ? { ...file.imageMediaMetadata } : null,
          subfolderPath: currentPath || null,
        });
      }
    }

    pageToken = res.data.nextPageToken ?? undefined;

    // Recurse into subfolders
    for (const sub of subfolders) {
      const subPath = currentPath ? `${currentPath}/${sub.name}` : sub.name;
      const subResults = await listImagesRecursively(sub.id, subPath);
      results.push(...subResults);
    }
  } while (pageToken);

  return results;
}

export interface SyncReport {
  added: number;
  updated: number;
  missing: { photoId: string; filename: string }[];
  duplicates: { filenames: string[]; md5Checksum: string }[];
  totalPhotos: number;
  totalBytes: number;
}

/**
 * Reconciles one event's Drive folder against the `photos` table.
 * Non-destructive: files that disappeared from Drive are reported as
 * "missing" rather than deleted, so a temporary Drive hiccup can't wipe out
 * published photos — an admin can decide what to do with the report.
 *
 * Uses the service-role client because sync writes many rows in one pass
 * and this is only ever invoked from an already-admin-gated route handler.
 */
export async function syncEventPhotos(eventId: string): Promise<SyncReport> {
  const supabase = await createClient();
  const admin = createAdminClient();

  const { data: event, error: eventError } = await supabase
    .from("events")
    .select("id, drive_folder_id, cover_photo_url")
    .eq("id", eventId)
    .single();

  if (eventError || !event) throw new Error("Event not found");
  if (!event.drive_folder_id) throw new Error("Event has no Drive folder configured");

  const driveFiles = await listImagesRecursively(event.drive_folder_id);

  const { data: existingPhotos } = await admin
    .from("photos")
    .select("id, drive_file_id, filename")
    .eq("event_id", eventId);

  const existingByDriveId = new Map((existingPhotos ?? []).map((p: any) => [p.drive_file_id, p]));
  const driveIds = new Set(driveFiles.map((f) => f.id));

  let added = 0;
  let updated = 0;

  const rows = driveFiles.map((file) => ({
    event_id: eventId,
    drive_file_id: file.id,
    filename: file.subfolderPath ? `${file.subfolderPath}/${file.name}` : file.name,
    thumbnail_url: file.thumbnailLink,
    full_url: `/api/photos/${file.id}/download`,
    width: file.width,
    height: file.height,
    size_bytes: file.sizeBytes,
    camera_make: file.cameraMake,
    camera_model: file.cameraModel,
    taken_at: file.takenAt,
    exif: file.exif,
    is_published: true,
  }));

  if (rows.length > 0) {
    const { error: upsertError } = await admin
      .from("photos")
      .upsert(rows, { onConflict: "event_id,drive_file_id" });
    if (upsertError) throw new Error(`Bulk upsert failed: ${upsertError.message}`);
  }

  for (const file of driveFiles) {
    if (existingByDriveId.has(file.id)) {
      updated += 1;
    } else {
      added += 1;
    }
  }

  const missing = (existingPhotos ?? [])
    .filter((p: any) => !driveIds.has(p.drive_file_id))
    .map((p: any) => ({ photoId: p.id, filename: p.filename }));

  // Duplicate detection via Drive's md5Checksum — same bytes uploaded twice under different names.
  const byChecksum = new Map<string, string[]>();
  for (const file of driveFiles) {
    if (!file.md5Checksum) continue;
    byChecksum.set(file.md5Checksum, [...(byChecksum.get(file.md5Checksum) ?? []), file.name]);
  }
  const duplicates = Array.from(byChecksum.entries())
    .filter(([, names]) => names.length > 1)
    .map(([md5Checksum, filenames]) => ({ md5Checksum, filenames }));

  const totalBytes = driveFiles.reduce((sum, f) => sum + f.sizeBytes, 0);

  let coverPhotoUrl = event.cover_photo_url;
  if (!coverPhotoUrl && driveFiles.length > 0) {
    const sortedFiles = [...driveFiles].sort((a, b) => {
      const dateA = a.takenAt || "";
      const dateB = b.takenAt || "";
      if (dateA && dateB) return dateA.localeCompare(dateB);
      if (dateA) return -1;
      if (dateB) return 1;
      return a.name.localeCompare(b.name);
    });
    const firstFile = sortedFiles[0];
    if (firstFile) {
      coverPhotoUrl = `/api/photos/${firstFile.id}/download`;
    }
  }

  await admin
    .from("events")
    .update({
      photo_count: driveFiles.length,
      storage_bytes: totalBytes,
      drive_last_synced_at: new Date().toISOString(),
      cover_photo_url: coverPhotoUrl,
    })
    .eq("id", eventId);

  await logActivity("photos_synced", {
    eventId,
    metadata: { added, updated, missing: missing.length, duplicates: duplicates.length },
  });

  return {
    added,
    updated,
    missing,
    duplicates,
    totalPhotos: driveFiles.length,
    totalBytes,
  };
}

export interface GlobalSyncReport {
  eventsDiscovered: number;
  eventsCreated: number;
  eventsSynced: number;
  details: {
    folderName: string;
    eventId: string;
    addedPhotos: number;
    updatedPhotos: number;
  }[];
  errors: string[];
}

export async function syncAllDriveEvents(): Promise<GlobalSyncReport> {
  const rootFolderId = process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID;
  if (!rootFolderId) {
    throw new Error("GOOGLE_DRIVE_ROOT_FOLDER_ID is not configured in environment variables");
  }

  const drive = getDriveClient();
  const admin = createAdminClient();

  const report: GlobalSyncReport = {
    eventsDiscovered: 0,
    eventsCreated: 0,
    eventsSynced: 0,
    details: [],
    errors: [],
  };

  interface DiscoveredEvent {
    folderId: string;
    folderName: string;
    academicYear: string | null;
    category: string | null;
    createdTime: string;
  }

  const discovered: DiscoveredEvent[] = [];

  // Recursive walk
  async function walk(folderId: string, currentPath: string[]) {
    let pageToken: string | undefined;
    const subfolders: { id: string; name: string }[] = [];
    let hasImages = false;

    try {
      do {
        const res = await drive.files.list({
          q: `'${folderId}' in parents and trashed = false`,
          fields: "nextPageToken, files(id, name, mimeType)",
          pageSize: 200,
          pageToken,
        });

        for (const file of res.data.files ?? []) {
          if (file.mimeType === "application/vnd.google-apps.folder") {
            subfolders.push({ id: file.id!, name: file.name! });
          } else if (file.mimeType?.startsWith("image/")) {
            hasImages = true;
          }
        }
        pageToken = res.data.nextPageToken ?? undefined;
      } while (pageToken);

      if (hasImages) {
        // Fetch creation time and actual folder name from metadata
        const meta = await drive.files.get({
          fileId: folderId,
          fields: "name, createdTime",
        });

        const folderName = meta.data.name ?? currentPath[currentPath.length - 1] ?? "Unnamed Event";
        const createdTime = meta.data.createdTime ?? new Date().toISOString();

        // Parse path for metadata: e.g. ["2025-26", "Workshops"]
        let academicYear: string | null = null;
        let category: string | null = null;

        for (const part of currentPath) {
          if (/^\d{4}-\d{2}$/.test(part) || /^\d{4}$/.test(part)) {
            academicYear = part;
          } else if (["workshops", "exhibitions", "instameets", "photowalks", "events"].includes(part.toLowerCase())) {
            category = part;
          } else if (!category && !academicYear) {
            category = part;
          } else if (academicYear && !category) {
            category = part;
          }
        }

        discovered.push({
          folderId,
          folderName,
          academicYear,
          category,
          createdTime,
        });
      }

      // Recurse into subfolders
      for (const sub of subfolders) {
        await walk(sub.id, [...currentPath, sub.name]);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      report.errors.push(`Failed walking folder ${folderId}: ${msg}`);
    }
  }

  // Start traversing
  try {
    await walk(rootFolderId, []);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    report.errors.push(`Traversal failed: ${msg}`);
    return report;
  }

  report.eventsDiscovered = discovered.length;

  // Process discovered events
  for (const item of discovered) {
    try {
      // 1. Check if event already exists
      let { data: event, error: fetchErr } = await admin
        .from("events")
        .select("id, title, slug")
        .eq("drive_folder_id", item.folderId)
        .maybeSingle();

      if (fetchErr) {
        report.errors.push(`Failed fetching event for folder ${item.folderName}: ${fetchErr.message}`);
        continue;
      }

      let eventId = event?.id;

      if (!event) {
        // 2. Auto-create the event
        const slug = await generateUniqueSlug(item.folderName, admin);
        const { data: newEvent, error: insertErr } = await admin
          .from("events")
          .insert({
            title: item.folderName,
            slug,
            drive_folder_id: item.folderId,
            academic_year: item.academicYear,
            category: item.category,
            event_date: item.createdTime ? item.createdTime.split("T")[0] : new Date().toISOString().split("T")[0],
            status: "published", // Auto-publish discovered events
          })
          .select("id")
          .single();

        if (insertErr) {
          report.errors.push(`Failed creating event for folder ${item.folderName}: ${insertErr.message}`);
          continue;
        }

        eventId = newEvent.id;
        report.eventsCreated++;
        await logActivity("event_created", { eventId, metadata: { title: item.folderName, syncedFromDrive: true } });
      }

      // 3. Sync photos inside the folder
      const syncRep = await syncEventPhotos(eventId);
      report.eventsSynced++;

      report.details.push({
        folderName: item.folderName,
        eventId,
        addedPhotos: syncRep.added,
        updatedPhotos: syncRep.updated,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      report.errors.push(`Failed syncing event ${item.folderName}: ${msg}`);
    }
  }

  return report;
}

async function generateUniqueSlug(baseTitle: string, adminClient: any): Promise<string> {
  const baseSlug = slugify(baseTitle);
  let slug = baseSlug;
  let counter = 1;
  while (true) {
    const { data, error } = await adminClient
      .from("events")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    if (!data && !error) {
      return slug;
    }
    slug = `${baseSlug}-${counter}`;
    counter++;
  }
}
