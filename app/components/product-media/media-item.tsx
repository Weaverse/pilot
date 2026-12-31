import { useTranslation } from "@weaverse/hydrogen/react-router";
import { lazy, Suspense } from "react";
import { preload } from "react-dom";
import { Image } from "~/components/image";
import type { MediaFragment } from "~/graphql/fragments";
import type { ImageAspectRatio } from "~/types/others";
import { cn } from "~/utils/cn";
import { calculateAspectRatio } from "~/utils/image";
import { ExternalVideo } from "./external-video";
import { getModel3dData } from "./model-utils";
import type {
  Media_ExternalVideo_Fragment,
  Media_MediaImage_Fragment,
  Media_Model3d_Fragment,
  Media_Video_Fragment,
} from "./types";

let LazyModelViewerItem = lazy(() =>
  import("./model-viewer-item").then((m) => ({ default: m.ModelViewerItem })),
);

export function MediaItem({
  media,
  imageAspectRatio,
  index,
  className,
  sizes = "(min-width: 1024px) 50vw, 80vw",
  mediaLayout = "grid",
}: {
  media: MediaFragment;
  imageAspectRatio: ImageAspectRatio;
  index: number;
  className?: string;
  sizes?: string;
  mediaLayout?: "grid" | "slider";
}) {
  const { t } = useTranslation();
  if (media.mediaContentType === "IMAGE") {
    const { image, alt } = media as Media_MediaImage_Fragment;
    return (
      <Image
        data={{ ...image, altText: alt || t("product.image") }}
        loading={index === 0 ? "eager" : "lazy"}
        fetchPriority={index === 0 ? "high" : undefined}
        className={cn("h-auto w-full object-cover", className)}
        aspectRatio={calculateAspectRatio(image, imageAspectRatio)}
        sizes={sizes}
      />
    );
  }
  if (media.mediaContentType === "VIDEO") {
    const mediaVideo = media as Media_Video_Fragment;
    const aspectRatio =
      imageAspectRatio === "adapt" ? undefined : imageAspectRatio;
    return (
      <div className={cn("relative overflow-hidden rounded-md", className)}>
        <video
          controls
          aria-label={mediaVideo.alt || t("product.video")}
          className="h-auto max-h-[80vh] w-full bg-black object-contain"
          style={{ aspectRatio }}
          onError={console.error}
        >
          <track
            kind="captions"
            src={mediaVideo.sources[0].url}
            label="English"
            srcLang="en"
            default
          />
          <source src={mediaVideo.sources[0].url} type="video/mp4" />
        </video>
      </div>
    );
  }
  if (media.mediaContentType === "MODEL_3D") {
    let model3d = media as Media_Model3d_Fragment;
    let { data, iosSrc } = getModel3dData(model3d);
    let aspectRatio =
      imageAspectRatio === "adapt" ? undefined : imageAspectRatio;

    // Grid: fill the cell; Slider: match the featured image's aspect ratio via CSS var
    let modelStyle: React.CSSProperties =
      mediaLayout === "grid"
        ? { aspectRatio, height: aspectRatio ? undefined : "100%" }
        : { aspectRatio: aspectRatio || "var(--featured-media-aspect-ratio)" };

    // Preload the GLB asset for the hero model
    if (index === 0) {
      preload(data.sources[0].url, { as: "fetch", crossOrigin: "anonymous" });
    }

    return (
      <div
        className={cn("relative overflow-hidden rounded-md", className)}
        style={modelStyle}
      >
        <Suspense fallback={<div className="h-full w-full bg-gray-100" />}>
          <LazyModelViewerItem
            data={data}
            iosSrc={iosSrc}
            loading={index === 0 ? "eager" : "lazy"}
            reveal={index === 0 ? "auto" : "interaction"}
            className="h-full w-full"
          />
        </Suspense>
      </div>
    );
  }
  if (media.mediaContentType === "EXTERNAL_VIDEO") {
    let externalVideo = media as Media_ExternalVideo_Fragment;
    return (
      <ExternalVideo
        data={externalVideo}
        className={cn(
          "aspect-video h-auto w-full overflow-hidden rounded-md",
          className,
        )}
      />
    );
  }
  return null;
}
