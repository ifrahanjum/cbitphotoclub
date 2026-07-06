"use client";

import { useState, useEffect } from "react";
import { Download, Heart, Share2, CheckSquare, Loader2, X, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSelectionStore } from "@/store/selection-store";
import { useFavoritesStore } from "@/store/favorites-store";
import { downloadPhotosAsZip } from "@/lib/utils/download";
import { ShareDialog } from "@/components/public/share-dialog";
import type { Photo } from "@/types/database";

export function GalleryToolbar({
  eventTitle,
  photos,
  selectMode,
  onToggleSelectMode,
  favoritesOnly,
  onToggleFavoritesOnly,
}: {
  eventTitle: string;
  photos: Photo[];
  selectMode: boolean;
  onToggleSelectMode: () => void;
  favoritesOnly: boolean;
  onToggleFavoritesOnly: () => void;
}) {
  const { selectedIds, clear } = useSelectionStore();
  const favoriteIds = useFavoritesStore((s) => s.favoriteIds);
  
  const [downloading, setDownloading] = useState<{ done: number; total: number } | null>(null);
  const [abortController, setAbortController] = useState<AbortController | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [isSyncing, setIsSyncing] = useState(false);

  async function handleSync() {
    setIsSyncing(true);
    setFeedbackMsg(null);
    try {
      const res = await fetch("/api/drive/sync-public", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setFeedbackMsg({ type: "error", text: data.error ?? "Sync failed" });
      } else {
        setFeedbackMsg({
          type: "success",
          text: `Synced! ${data.eventsDiscovered} events, ${data.eventsCreated} new.`,
        });
        // Reload to show new photos
        setTimeout(() => window.location.reload(), 1500);
      }
    } catch {
      setFeedbackMsg({ type: "error", text: "Sync request failed" });
    } finally {
      setIsSyncing(false);
    }
  }

  const selectedPhotos = photos.filter((p) => selectedIds.has(p.id));

  // Auto-hide success or error notifications after 4 seconds
  useEffect(() => {
    if (feedbackMsg) {
      const timer = setTimeout(() => setFeedbackMsg(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [feedbackMsg]);

  async function handleDownload(target: Photo[], zipName: string) {
    if (target.length === 0) return;
    
    const controller = new AbortController();
    setAbortController(controller);
    setDownloading({ done: 0, total: target.length });
    setFeedbackMsg(null);

    try {
      const result = await downloadPhotosAsZip(target, zipName, {
        onProgress: (done, total) => setDownloading({ done, total }),
        signal: controller.signal,
      });

      if (result && result.failed.length > 0) {
        setFeedbackMsg({
          type: "error",
          text: `Downloaded with ${result.failed.length} failed files.`,
        });
      } else {
        setFeedbackMsg({
          type: "success",
          text: "Download completed successfully!",
        });
      }
    } catch (err: any) {
      if (err.message === "Download cancelled") {
        setFeedbackMsg({
          type: "error",
          text: "Download was cancelled.",
        });
      } else {
        setFeedbackMsg({
          type: "error",
          text: err instanceof Error ? err.message : "Download failed.",
        });
      }
    } finally {
      setDownloading(null);
      setAbortController(null);
    }
  }

  function handleCancel() {
    if (abortController) {
      abortController.abort();
    }
  }

  return (
    <div className="mb-6 flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={selectMode ? "default" : "outline"}
          size="sm"
          onClick={() => {
            if (selectMode) clear();
            onToggleSelectMode();
          }}
        >
          {selectMode ? <X className="h-4 w-4" /> : <CheckSquare className="h-4 w-4" />}
          {selectMode ? `${selectedIds.size} selected` : "Select"}
        </Button>

        <Button
          variant={favoritesOnly ? "default" : "outline"}
          size="sm"
          onClick={onToggleFavoritesOnly}
        >
          <Heart className={favoritesOnly ? "h-4 w-4 fill-current" : "h-4 w-4"} />
          Favorites ({favoriteIds.length})
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {feedbackMsg && (
          <span
            className={`text-xs px-2.5 py-1 rounded border mr-2 font-medium ${
              feedbackMsg.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500"
                : "bg-destructive/10 border-destructive/30 text-destructive"
            }`}
          >
            {feedbackMsg.text}
          </span>
        )}

        {downloading ? (
          <div className="flex items-center gap-2.5 rounded-md bg-accent px-3 py-1.5 text-sm border border-border">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
            <span className="font-medium text-muted-foreground text-xs">
              Downloading: {Math.round((downloading.done / downloading.total) * 100)}% ({downloading.done}/{downloading.total})
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-1.5 text-[10px] uppercase font-bold text-destructive hover:bg-destructive/10"
              onClick={handleCancel}
            >
              Cancel
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {selectMode && selectedIds.size > 0 && (
              <Button
                size="sm"
                onClick={() => handleDownload(selectedPhotos, `${eventTitle}-selected.zip`)}
              >
                <Download className="h-4 w-4" />
                Download selected
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => handleDownload(photos, `${eventTitle}.zip`)}
            >
              <Download className="h-4 w-4" />
              Download all
            </Button>

            <Button variant="outline" size="sm" onClick={() => setShareOpen(true)}>
              <Share2 className="h-4 w-4" />
              Share
            </Button>

            <Button variant="outline" size="sm" onClick={handleSync} disabled={isSyncing}>
              <RefreshCw className={`h-4 w-4 ${isSyncing ? "animate-spin" : ""}`} />
              {isSyncing ? "Syncing..." : "Sync"}
            </Button>
          </div>
        )}
      </div>

      {shareOpen && (
        <ShareDialog
          url={typeof window !== "undefined" ? window.location.href : ""}
          title={eventTitle}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}
