"use client";

import { useState } from "react";
import { RefreshCw, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

export function GlobalDriveSync() {
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleSyncAll() {
    setBusy(true);
    setError(null);
    setReport(null);
    try {
      const res = await fetch("/api/drive/sync-all", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Global sync failed");
      } else {
        setReport(data);
        router.refresh(); // Refresh server component data
      }
    } catch {
      setError("Request failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-6 rounded-lg border border-border p-4 bg-muted/20">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-sm">Global Sync</h3>
          <p className="text-xs text-muted-foreground">
            Recursively scan the root Drive folder to auto-create missing events and sync all photos.
          </p>
        </div>
        <Button onClick={handleSyncAll} disabled={busy}>
          <RefreshCw className={busy ? "mr-2 h-4 w-4 animate-spin" : "mr-2 h-4 w-4"} />
          {busy ? "Syncing All..." : "Sync All from Drive"}
        </Button>
      </div>

      {error && (
        <div className="mt-3 flex items-center gap-2 text-sm text-red-500">
          <AlertCircle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}

      {report && (
        <div className="mt-3 rounded-md bg-muted/50 p-3 text-sm space-y-1">
          <div className="flex items-center gap-1.5 text-emerald-500 font-medium">
            <CheckCircle2 className="h-4 w-4" />
            <span>Global Sync Completed</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Discovered: {report.eventsDiscovered} · Created: {report.eventsCreated} · Synced: {report.eventsSynced}
          </p>
          {report.details.length > 0 && (
            <div className="mt-2 text-xs border-t border-border pt-2 max-h-40 overflow-y-auto">
              <span className="font-semibold text-foreground">Details:</span>
              <ul className="list-disc pl-4 mt-1 space-y-0.5">
                {report.details.map((d: any, i: number) => (
                  <li key={i}>
                    {d.folderName}: added {d.addedPhotos}, updated {d.updatedPhotos}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {report.errors.length > 0 && (
            <div className="mt-2 text-xs border-t border-border pt-2 max-h-40 overflow-y-auto text-red-500">
              <span className="font-semibold">Errors encountered:</span>
              <ul className="list-disc pl-4 mt-1 space-y-0.5">
                {report.errors.map((e: string, i: number) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
