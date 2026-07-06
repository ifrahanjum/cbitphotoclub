"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { motion } from "framer-motion";
import PhotoAlbum, { type RenderPhotoProps } from "react-photo-album";
import { Heart, Check, Download, Folder, ChevronRight } from "lucide-react";
import type { Event, Photo } from "@/types/database";
import { useFavoritesStore } from "@/store/favorites-store";
import { useSelectionStore } from "@/store/selection-store";
import { GalleryToolbar } from "@/components/public/gallery-toolbar";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";
import { downloadSinglePhoto } from "@/lib/utils/download";

// The lightbox (and its plugins) are only needed once someone opens a
// photo, so they're loaded as a separate chunk instead of bloating the
// gallery grid's initial bundle. No SSR needed — it's purely interactive.
const PhotoLightbox = dynamic(() => import("@/components/public/photo-lightbox"), {
  ssr: false,
});

export function GalleryClient({ event, photos }: { event: Event; photos: Photo[] }) {
  const [selectMode, setSelectMode] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(-1);
  const [currentPath, setCurrentPath] = useState<string>("");

  const { isFavorite, toggleFavorite } = useFavoritesStore();
  const { isSelected, toggle: toggleSelected } = useSelectionStore();

  // Determine if the event has any subfolders at all
  const hasAnySubfolders = useMemo(() => {
    return photos.some((p) => p.filename.includes("/"));
  }, [photos]);

  // Group photos by subfolders for the current path
  const { folders, filesAtCurrentPath } = useMemo(() => {
    if (!hasAnySubfolders) {
      return { folders: [], filesAtCurrentPath: photos };
    }

    const foldersSet = new Set<string>();
    const files: Photo[] = [];

    photos.forEach((photo) => {
      const name = photo.filename;
      if (currentPath === "") {
        // Root level
        if (name.includes("/")) {
          const firstSegment = name.split("/")[0] || "";
          foldersSet.add(firstSegment);
        } else {
          files.push(photo);
        }
      } else {
        // Inside a subfolder
        const prefix = currentPath + "/";
        if (name.startsWith(prefix)) {
          const remaining = name.substring(prefix.length);
          if (remaining.includes("/")) {
            const nextSegment = remaining.split("/")[0] || "";
            foldersSet.add(currentPath + "/" + nextSegment);
          } else {
            files.push(photo);
          }
        }
      }
    });

    return {
      folders: Array.from(foldersSet).sort(),
      filesAtCurrentPath: files,
    };
  }, [photos, currentPath, hasAnySubfolders]);

  const visiblePhotos = useMemo(
    () => (favoritesOnly ? filesAtCurrentPath.filter((p) => isFavorite(p.id)) : filesAtCurrentPath),
    [favoritesOnly, filesAtCurrentPath, isFavorite]
  );

  const albumPhotos = useMemo(
    () =>
      visiblePhotos.map((p) => ({
        src: `https://drive.google.com/thumbnail?sz=w600&id=${p.drive_file_id}`,
        width: p.width ?? 1200,
        height: p.height ?? 800,
        key: p.id,
      })),
    [visiblePhotos]
  );

  if (photos.length === 0) {
    return (
      <EmptyState
        title="No photos published yet"
        description="Check back once the post-processing team finishes editing."
      />
    );
  }

  return (
    <>
      <GalleryToolbar
        eventTitle={event.title}
        photos={photos}
        selectMode={selectMode}
        onToggleSelectMode={() => setSelectMode((v) => !v)}
        favoritesOnly={favoritesOnly}
        onToggleFavoritesOnly={() => setFavoritesOnly((v) => !v)}
      />

      {/* Breadcrumb Trail */}
      {hasAnySubfolders && (
        <div className="mb-6 flex items-center gap-1.5 flex-wrap rounded-md bg-muted/40 px-3 py-2 text-sm border border-border">
          <button
            onClick={() => setCurrentPath("")}
            className="flex items-center gap-1.5 font-medium hover:text-primary transition-colors text-muted-foreground"
          >
            <Folder className="h-4 w-4 text-sky-500" />
            Gallery Root
          </button>

          {currentPath.split("/").filter(Boolean).map((segment, index, arr) => {
            const isLast = index === arr.length - 1;
            const targetPath = arr.slice(0, index + 1).join("/");

            return (
              <div key={index} className="flex items-center gap-1.5">
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" />
                <button
                  disabled={isLast}
                  onClick={() => setCurrentPath(targetPath)}
                  className={`font-medium hover:text-primary transition-colors ${
                    isLast ? "text-foreground cursor-default" : "text-muted-foreground"
                  }`}
                >
                  {segment}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Folder Tiles grid */}
      {folders.length > 0 && (
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {folders.map((folderPath) => {
            const folderName = folderPath.split("/").pop() || folderPath;
            // Count photos in this folder recursively
            const itemCount = photos.filter(
              (p) => p.filename.startsWith(folderPath + "/") || p.filename === folderPath
            ).length;

            return (
              <button
                key={folderPath}
                onClick={() => setCurrentPath(folderPath)}
                className="group flex items-center gap-3.5 rounded-xl border border-border bg-card p-4 hover:bg-muted/30 transition-all text-left hover:shadow-md hover:border-sky-500/50"
              >
                <div className="rounded-lg bg-sky-500/10 p-2.5 text-sky-500 group-hover:scale-110 transition-transform">
                  <Folder className="h-5 w-5 fill-sky-500/20" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-foreground group-hover:text-sky-500 transition-colors line-clamp-1">
                    {folderName}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    {itemCount} {itemCount === 1 ? "photo" : "photos"}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {visiblePhotos.length === 0 ? (
        <EmptyState
          title="No favorites yet"
          description="Tap the heart on any photo to save it here."
        />
      ) : (
        <PhotoAlbum
          layout="masonry"
          photos={albumPhotos}
          columns={(containerWidth: number) =>
            containerWidth < 640 ? 2 : containerWidth < 1024 ? 3 : 4
          }
          spacing={12}
          onClick={({ index }: { index: number }) => {
            if (!selectMode) setLightboxIndex(index);
          }}
          renderPhoto={({ photo, wrapperStyle, imageProps }: any) => {
            const originalPhoto = visiblePhotos.find((p) => p.id === photo.key)!;
            return (
              <PhotoTile
                wrapperStyle={wrapperStyle}
                photo={originalPhoto}
                eventTitle={event.title}
                selectMode={selectMode}
                selected={isSelected(originalPhoto.id)}
                favorite={isFavorite(originalPhoto.id)}
                onToggleSelect={() => toggleSelected(originalPhoto.id)}
                onToggleFavorite={() => toggleFavorite(originalPhoto.id)}
                onClick={imageProps.onClick}
              />
            );
          }}
        />
      )}

      {lightboxIndex >= 0 && (
        <PhotoLightbox
          photos={visiblePhotos}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(-1)}
        />
      )}
    </>
  );
}

interface PhotoTileProps {
  photo: Photo;
  eventTitle: string;
  wrapperStyle: React.CSSProperties;
  selectMode: boolean;
  selected: boolean;
  favorite: boolean;
  onToggleSelect: () => void;
  onToggleFavorite: () => void;
  onClick?: React.MouseEventHandler;
}

function PhotoTile({
  photo,
  eventTitle,
  wrapperStyle,
  selectMode,
  selected,
  favorite,
  onToggleSelect,
  onToggleFavorite,
  onClick,
}: PhotoTileProps) {
  return (
    <motion.div
      style={wrapperStyle}
      onClick={onClick}
      initial={{ opacity: 0, scale: 0.98 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, margin: "10%" }}
      transition={{ duration: 0.35 }}
      className={cn(
        "group relative cursor-pointer overflow-hidden rounded-lg",
        selected && "ring-2 ring-primary ring-offset-2 ring-offset-background"
      )}
    >
      <Image
        src={`https://drive.google.com/thumbnail?sz=w600&id=${photo.drive_file_id}`}
        alt={`Photo from ${eventTitle}`}
        fill
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
      />

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />

      <button
        aria-label={favorite ? "Remove from favorites" : "Add to favorites"}
        aria-pressed={favorite}
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite();
        }}
        className="absolute right-2 top-2 rounded-full bg-black/40 p-1.5 text-white backdrop-blur-sm opacity-0 transition-opacity group-hover:opacity-100 data-[active=true]:opacity-100"
        data-active={favorite}
      >
        <Heart className={favorite ? "h-4 w-4 fill-current" : "h-4 w-4"} aria-hidden="true" />
      </button>

      {!selectMode && (
        <button
          aria-label="Download photo"
          onClick={(e) => {
            e.stopPropagation();
            downloadSinglePhoto(photo);
          }}
          className="absolute left-2 top-2 rounded-full bg-black/40 p-1.5 text-white backdrop-blur-sm opacity-0 transition-opacity group-hover:opacity-100"
        >
          <Download className="h-4 w-4" />
        </button>
      )}

      {selectMode && (
        <button
          aria-label={selected ? "Deselect photo" : "Select photo"}
          aria-pressed={selected}
          onClick={(e) => {
            e.stopPropagation();
            onToggleSelect();
          }}
          className={cn(
            "absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-md border-2 border-white bg-black/30 backdrop-blur-sm",
            selected && "bg-primary"
          )}
        >
          {selected && <Check className="h-4 w-4 text-primary-foreground" aria-hidden="true" />}
        </button>
      )}
    </motion.div>
  );
}
