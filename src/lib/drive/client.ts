import { google } from "googleapis";

let cachedDrive: ReturnType<typeof google.drive> | null = null;

/**
 * Service-account Drive client, server-only. Never import this into
 * client components — the private key must stay server-side.
 *
 * The service account needs "Viewer" access on the club's Drive folder
 * tree (shared with its email address) — it never needs write access,
 * since the club uploads originals manually and this app only reads.
 */
export function getDriveClient() {
  if (cachedDrive) return cachedDrive;

  const clientEmail = process.env.GOOGLE_DRIVE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_DRIVE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!clientEmail || !privateKey) {
    throw new Error(
      "Google Drive credentials are not configured (GOOGLE_DRIVE_CLIENT_EMAIL / GOOGLE_DRIVE_PRIVATE_KEY)"
    );
  }

  const auth = new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ["https://www.googleapis.com/auth/drive.readonly"],
  });

  cachedDrive = google.drive({ version: "v3", auth });
  return cachedDrive;
}
