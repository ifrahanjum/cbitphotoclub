"use client";

import Lightbox, { useLightboxState } from "yet-another-react-lightbox";
import Fullscreen from "yet-another-react-lightbox/plugins/fullscreen";
import Slideshow from "yet-another-react-lightbox/plugins/slideshow";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import Thumbnails from "yet-another-react-lightbox/plugins/thumbnails";
import Counter from "yet-another-react-lightbox/plugins/counter";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/thumbnails.css";
import "yet-another-react-lightbox/plugins/counter.css";
import { Download } from "lucide-react";
import type { Photo } from "@/types/database";
import { PhotoLightboxCaption } from "@/components/public/photo-lightbox-caption";
import { downloadSinglePhoto } from "@/lib/utils/download";

export default function PhotoLightbox({
  photos,
  index,
  onClose,
}: {
  photos: Photo[];
  index: number;
  onClose: () => void;
}) {
  return (
    <Lightbox
      open={index >= 0}
      index={index}
      close={onClose}
      slides={photos.map((p) => ({
        src: `https://drive.google.com/thumbnail?sz=w1600&id=${p.drive_file_id}`,
        width: p.width ?? undefined,
        height: p.height ?? undefined,
      }))}
      plugins={[Fullscreen, Slideshow, Zoom, Thumbnails, Counter]}
      slideshow={{ autoplay: false, delay: 3500 }}
      counter={{ container: { style: { top: 0 } } }}
      toolbar={{
        buttons: [
          "slideshow",
          "fullscreen",
          "zoom",
          "thumbnails",
          <LightboxDownloadButton key="download" photos={photos} />,
          "close",
        ],
      }}
      render={{
        slideFooter: ({ slide }) => {
          const photo = photos.find(
            (p) => (slide as { src: string }).src.includes(p.drive_file_id)
          );
          return photo ? <PhotoLightboxCaption photo={photo} /> : null;
        },
      }}
    />
  );
}

function LightboxDownloadButton({ photos }: { photos: Photo[] }) {
  const { currentIndex } = useLightboxState();
  const photo = photos[currentIndex];
  if (!photo) return null;
  return (
    <button
      key="download-button"
      type="button"
      aria-label="Download photo"
      className="yarl__button"
      onClick={() => downloadSinglePhoto(photo)}
    >
      <Download className="h-5 w-5" />
    </button>
  );
}
