import * as Dialog from "@radix-ui/react-dialog";
import * as VisuallyHidden from "@radix-ui/react-visually-hidden";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { Button } from "~/components/button";
import { Icon } from "~/components/icon";
import { Image } from "~/components/image";
import type { MediaFragment } from "~/graphql/fragments";
import { ScrollArea } from "~/components/scroll-area";
import { ShopifyInboxOverlayGuard } from "~/components/shopify-inbox";
import { Spinner } from "~/components/spinner";
import { cn } from "~/utils/cn";
import { calculateAspectRatio } from "~/utils/image";
import { parseGid } from "~/utils/shopify";
import { ExternalVideo } from "./external-video";
import { getModel3dData } from "./model-utils";
import { ModelViewer } from "./model-viewer";
import type {
  Media_ExternalVideo_Fragment,
  Media_MediaImage_Fragment,
  Media_Model3d_Fragment,
  Media_Video_Fragment,
} from "./types";

export function ZoomModal({
  media,
  zoomMediaId,
  setZoomMediaId,
  open,
  onOpenChange,
}: {
  media: MediaFragment[];
  zoomMediaId: string;
  setZoomMediaId: (id: string) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [isImageLoading, setIsImageLoading] = useState(false);
  const [previousMediaId, setPreviousMediaId] = useState(zoomMediaId);

  const zoomMedia = media.find((med) => med.id === zoomMediaId);
  const zoomMediaIndex = media.findIndex((med) => med.id === zoomMediaId);
  const nextMedia = media[zoomMediaIndex + 1] ?? media[0];
  const prevMedia = media[zoomMediaIndex - 1] ?? media.at(-1);

  // Handle loading state when media changes
  useEffect(() => {
    if (zoomMediaId !== previousMediaId) {
      const currentMedia = media.find((med) => med.id === zoomMediaId);
      if (currentMedia?.mediaContentType === "IMAGE") {
        const imageMedia = currentMedia as Media_MediaImage_Fragment;
        const previousMedia = media.find((med) => med.id === previousMediaId);
        const previousImageUrl =
          previousMedia?.mediaContentType === "IMAGE"
            ? (previousMedia as Media_MediaImage_Fragment).image?.url
            : null;

        // Only show loading if switching to a different image
        if (imageMedia.image?.url !== previousImageUrl) {
          setIsImageLoading(true);
        }
      } else {
        setIsImageLoading(false);
      }
      setPreviousMediaId(zoomMediaId);
    }
  }, [zoomMediaId, previousMediaId, media]);

  function scrollToMedia(id: string) {
    const { id: mediaId } = parseGid(id);
    const mediaElement = document.getElementById(`zoom-media--${mediaId}`);
    if (mediaElement && scrollAreaRef.current) {
      const isVisible = isVisibleInParent(mediaElement, scrollAreaRef.current);
      if (!isVisible) {
        mediaElement.scrollIntoView({ behavior: "smooth" });
      }
    }
  }

  // Keyboard listener uses the current props for one modal session.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        setZoomMediaId(nextMedia.id);
        scrollToMedia(nextMedia.id);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        setZoomMediaId(prevMedia.id);
        scrollToMedia(prevMedia.id);
      }
    }
    if (open) {
      window.requestAnimationFrame(() => scrollToMedia(zoomMediaId));
      window.addEventListener("keydown", handleKeyDown);
    } else {
      window.removeEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
    // oxlint-disable-next-line react/exhaustive-deps -- keyboard listener uses current props for one modal session
  }, [open, zoomMediaId, setZoomMediaId, nextMedia, prevMedia]);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="data-[state=open]:animate-fade-in fixed inset-0 z-10 bg-white" />
        <Dialog.Content
          onCloseAutoFocus={(e) => e.preventDefault()}
          className={clsx([
            "[--slide-up-from:20px]",
            "data-[state=open]:animate-slide-up",
            "fixed inset-0 z-10 w-screen",
          ])}
          aria-describedby={undefined}
        >
          <ShopifyInboxOverlayGuard />
          <div className="bg-background relative flex h-full w-full items-center justify-center">
            <VisuallyHidden.Root asChild>
              <Dialog.Title>{t("accessibility.mediaZoom")}</Dialog.Title>
            </VisuallyHidden.Root>
            <div className="absolute top-10 left-8 hidden lg:block">
              <ScrollArea ref={scrollAreaRef} className="max-h-175" size="sm">
                <div className="w-24 space-y-2 pr-2">
                  {media.map(({ id, previewImage, alt, mediaContentType }) => {
                    const { id: mediaId } = parseGid(id);
                    return (
                      <div
                        key={id}
                        id={`zoom-media--${mediaId}`}
                        className={cn(
                          "relative bg-gray-100",
                          "h-auto! cursor-pointer overflow-hidden rounded-lg border border-transparent p-1 transition-colors",
                          zoomMediaId === id && "border-line",
                        )}
                        onClick={() => setZoomMediaId(id)}
                      >
                        <Image
                          data={{
                            ...previewImage,
                            altText: alt || t("product.image"),
                          }}
                          loading="lazy"
                          width={200}
                          className="h-auto w-full object-cover"
                          sizes="auto"
                        />
                        {mediaContentType === "VIDEO" && (
                          <div className="absolute right-2 bottom-2 rounded-sm bg-gray-800 p-1 text-white">
                            <Icon name="video-camera" className="size-5" />
                          </div>
                        )}
                        {mediaContentType === "MODEL_3D" && (
                          <div className="absolute right-2 bottom-2 rounded-sm bg-gray-800 p-1 text-white">
                            <Icon name="cube" className="size-5" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </div>
            <div
              className={cn(
                "relative",
                zoomMedia?.mediaContentType !== "IMAGE" && "h-full",
              )}
            >
              {isImageLoading && <Spinner />}
              <ZoomMedia
                media={zoomMedia}
                onImageLoad={() => setIsImageLoading(false)}
              />
            </div>
            <Dialog.Close
              className="absolute top-4 right-4 z-1"
              aria-label={t("accessibility.close")}
            >
              <Icon name="x" className="h-6 w-6" />
            </Dialog.Close>
            <div className="absolute right-10 bottom-10 left-10 flex items-center justify-center gap-2 md:left-auto">
              <Button
                variant="secondary"
                className="border-line-subtle"
                aria-label={t("accessibility.previousMedia")}
                onClick={() => {
                  setZoomMediaId(prevMedia.id);
                  scrollToMedia(prevMedia.id);
                }}
              >
                <Icon name="arrow-left" className="h-4.5 w-4.5" />
              </Button>
              <Button
                variant="secondary"
                className="border-line-subtle"
                aria-label={t("accessibility.nextMedia")}
                onClick={() => {
                  setZoomMediaId(nextMedia.id);
                  scrollToMedia(nextMedia.id);
                }}
              >
                <Icon name="arrow-right" className="h-4.5 w-4.5" />
              </Button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ZoomMedia({
  media,
  onImageLoad,
}: {
  media: MediaFragment | undefined;
  onImageLoad?: () => void;
}) {
  const { t } = useTranslation();
  if (!media) {
    return null;
  }
  if (media.mediaContentType === "IMAGE") {
    const { image, alt } = media as Media_MediaImage_Fragment;
    return (
      <Image
        data={{ ...image, altText: alt || t("product.image") }}
        loading="lazy"
        className="h-auto w-auto object-cover md:h-full lg:max-w-[calc(100vw-16rem)] [&>img]:max-h-screen"
        width={4096}
        aspectRatio={calculateAspectRatio(image, "adapt")}
        sizes="auto"
        onLoad={onImageLoad}
      />
    );
  }
  if (media.mediaContentType === "VIDEO") {
    let mediaVideo = media as Media_Video_Fragment;
    return (
      <video controls className="h-auto rounded-md object-cover md:h-full">
        <track kind="captions" />
        <source src={mediaVideo.sources[0].url} type="video/mp4" />
      </video>
    );
  }
  if (media.mediaContentType === "MODEL_3D") {
    let model3d = media as Media_Model3d_Fragment;
    let { data, iosSrc } = getModel3dData(model3d);
    return (
      <div
        className="overflow-hidden rounded-md"
        style={{ width: "min(80vw, 80vh)", height: "80vh" }}
      >
        <ModelViewer data={data} iosSrc={iosSrc} className="h-full w-full" />
      </div>
    );
  }
  if (media.mediaContentType === "EXTERNAL_VIDEO") {
    let externalVideo = media as Media_ExternalVideo_Fragment;
    return (
      <ExternalVideo
        data={externalVideo}
        className="aspect-video h-auto w-auto overflow-hidden rounded-md md:h-full lg:max-w-[calc(100vw-16rem)]"
      />
    );
  }
  return null;
}

function isVisibleInParent(child: HTMLElement, parent: HTMLElement) {
  const childRect = child.getBoundingClientRect();
  const parentRect = parent.getBoundingClientRect();
  return (
    childRect.top >= parentRect.top &&
    childRect.bottom <= parentRect.bottom &&
    childRect.left >= parentRect.left &&
    childRect.right <= parentRect.right
  );
}

export interface ZoomButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {}

export function ZoomButton({ className, ...props }: ZoomButtonProps) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className={clsx(
        "rounded-xl border border-transparent p-2 text-center",
        "transition-all duration-200",
        "bg-white text-gray-900 hover:bg-gray-800 hover:text-white",
        className,
      )}
      aria-label={t("accessibility.zoomMedia")}
      {...props}
    >
      <Icon name="arrows-out-simple" className="h-5 w-5" />
    </button>
  );
}
