"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, XCircle, RefreshCw, FolderSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/utils";
import type { SyncReport } from "@/lib/drive/drive.service";

interface EventRow {
  id: string;
  title: string;
  drive_folder_id: string | null;
  drive_last_synced_at: string | null;
  photo_count: number;
  storage_bytes: number;
}

export function DriveSyncPanel({ event }: { event: EventRow }) {
  const [validation, setValidation] = useState<{ valid: boolean; message: string } | null>(null);
  const [report, setReport] = useState<SyncReport | null>(null);
  const [busy, setBusy] = useState<"validate" | "sync" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleValidate() {
    if (!event.drive_folder_id) return;
    setBusy("validate");
    setError(null);
    try {
      const res = await fetch("/api/drive/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folderId: event.drive_folder_id }),
      });
      const data = await res.json();
      setValidation(
        data.valid
          ? { valid: true, message: `"${data.folderName}" — ${data.imageCount}+ images visible` }
          : { valid: false, message: data.error ?? "Could not validate folder" }
      );
    } catch {
      setValidation({ valid: false, message: "Request failed" });
    } finally {
      setBusy(null);
    }
  }

  async function handleSync() {
    if (!event.drive_folder_id) return;
    setBusy("sync");
    setError(null);
    setReport(null);
    try {
      const res = await fetch("/api/drive/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: event.id }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error ?? "Sync failed");
      else setReport(data);
    } catch {
      setError("Request failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href={`/admin/events/${event.id}/edit`} className="font-medium hover:underline">
            {event.title}
          </Link>
          <p className="text-xs text-muted-foreground">
            {event.photo_count} photos · {formatBytes(event.storage_bytes)} ·{" "}
            {event.drive_last_synced_at
              ? `last synced ${new Date(event.drive_last_synced_at).toLocaleString()}`
              : "never synced"}
          </p>
        </div>

        {event.drive_folder_id ? (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleValidate} disabled={busy !== null}>
              <FolderSearch className="h-4 w-4" />
              {busy === "validate" ? "Checking…" : "Validate"}
            </Button>
            <Button size="sm" onClick={handleSync} disabled={busy !== null}>
              <RefreshCw className={busy === "sync" ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
              {busy === "sync" ? "Syncing…" : "Sync now"}
            </Button>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            No Drive folder set —{" "}
            <Link href={`/admin/events/${event.id}/edit`} className="underline">
              add one
            </Link>
          </p>
        )}
      </div>

      {validation && (
        <p
          className={`mt-3 flex items-center gap-1.5 text-sm ${
            validation.valid ? "text-emerald-500" : "text-red-500"
          }`}
        >
          {validation.valid ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
          {validation.message}
        </p>
      )}

      {error && <p className="mt-3 text-sm text-red-500">{error}</p>}

      {report && (
        <div className="mt-3 rounded-md bg-muted/50 p-3 text-sm">
          <p>
            {report.added} added · {report.updated} updated · {report.missing.length} missing ·{" "}
            {report.duplicates.length} duplicate sets
          </p>
          {report.missing.length > 0 && (
            <p className="mt-1 text-xs text-muted-foreground">
              Missing from Drive (not deleted automatically):{" "}
              {report.missing.map((m) => m.filename).join(", ")}
            </p>
          )}
          {report.duplicates.length > 0 && (
            <p className="mt-1 text-xs text-muted-foreground">
              Possible duplicates:{" "}
              {report.duplicates.map((d) => d.filenames.join(" = ")).join("; ")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
