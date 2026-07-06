import JSZip from "jszip";
import type { Photo } from "@/types/database";

function saveBlobAs(blob: Blob, filename: string) {
  if (typeof window === "undefined") return;
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.split("/").pop() || filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Delay revocation to ensure browser has processed the download trigger
  setTimeout(() => {
    window.URL.revokeObjectURL(url);
  }, 1000);
}

export async function downloadSinglePhoto(photo: Photo) {
  if (!photo.full_url) return;
  const cleanFilename = photo.filename.split("/").pop() || photo.filename;

  const isRelative = photo.full_url.startsWith("/");
  const isSameOrigin = typeof window !== "undefined" && photo.full_url.startsWith(window.location.origin);

  if (isRelative || isSameOrigin) {
    const a = document.createElement("a");
    a.href = photo.full_url;
    a.download = cleanFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  // Cross-origin fallback (e.g. mock Unsplash images)
  try {
    const res = await fetch(photo.full_url);
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const blob = await res.blob();
    saveBlobAs(blob, cleanFilename);
  } catch (err) {
    console.error("Single photo download failed:", err);
    alert(`Failed to download ${cleanFilename}. Please try again.`);
  }
}

interface ZipDownloadOptions {
  onProgress?: (completed: number, total: number) => void;
  onFileError?: (photo: Photo) => void;
  signal?: AbortSignal;
}

/**
 * Downloads a set of photos as a single ZIP.
 * Processes fetches in parallel chunks of 4 to prevent network congestion
 * and API rate limits.
 */
export async function downloadPhotosAsZip(
  photos: Photo[],
  zipName: string,
  { onProgress, onFileError, signal }: ZipDownloadOptions = {}
) {
  const zip = new JSZip();
  let completed = 0;
  const CONCURRENCY = 4;
  const queue = [...photos];
  const activeDownloads = new Set<Promise<void>>();
  const failed: Photo[] = [];
  const seenFilenames = new Set<string>();

  const downloadTask = async (photo: Photo) => {
    if (signal?.aborted) return;
    try {
      if (!photo.full_url) throw new Error("missing full_url");
      
      // Deduplicate filenames in the ZIP
      let name = photo.filename;
      let counter = 1;
      const dotIndex = name.lastIndexOf(".");
      const base = dotIndex !== -1 ? name.substring(0, dotIndex) : name;
      const ext = dotIndex !== -1 ? name.substring(dotIndex) : "";
      while (seenFilenames.has(name)) {
        name = `${base}_${counter}${ext}`;
        counter++;
      }
      seenFilenames.add(name);

      const res = await fetch(photo.full_url, { signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      zip.file(name, blob);
    } catch (err: any) {
      if (err.name === "AbortError" || signal?.aborted) return;
      failed.push(photo);
      onFileError?.(photo);
    } finally {
      completed += 1;
      onProgress?.(completed, photos.length);
    }
  };

  while (queue.length > 0 && !signal?.aborted) {
    while (activeDownloads.size < CONCURRENCY && queue.length > 0) {
      const nextPhoto = queue.shift()!;
      const promise = downloadTask(nextPhoto).then(() => {
        activeDownloads.delete(promise);
      });
      activeDownloads.add(promise);
    }
    if (activeDownloads.size > 0) {
      await Promise.race(activeDownloads);
    }
  }

  // Wait for all remaining active downloads to complete
  if (activeDownloads.size > 0 && !signal?.aborted) {
    await Promise.all(activeDownloads);
  }

  if (signal?.aborted) {
    throw new Error("Download cancelled");
  }

  // If everything failed, abort ZIP generation
  if (completed - failed.length === 0) {
    throw new Error("All image downloads failed");
  }

  const blob = await zip.generateAsync({ type: "blob" });
  if (signal?.aborted) {
    throw new Error("Download cancelled");
  }

  saveBlobAs(blob, zipName);
  return { failed };
}
