import * as Dialog from "@radix-ui/react-dialog";
import * as VisuallyHidden from "@radix-ui/react-visually-hidden";
import {
  getThemeElementProps,
  useStudioSelection,
  useThemeSettings,
  useTranslation,
} from "@weaverse/hydrogen/react-router";
import { useEffect, useState } from "react";
import { useFetcher, useLocation } from "react-router";
import { Banner } from "~/components/banner";
import { Button } from "~/components/button";
import { Icon } from "~/components/icon";
import { Image } from "~/components/image";
import { ShopifyInboxOverlayGuard } from "~/components/shopify-inbox";
import { useWeaverseStudioCheck } from "~/hooks/use-weaverse-studio-check";
import type { ThemeSettings } from "~/types/weaverse";
import { newsletterSettings } from "~/weaverse/settings/newsletter";
import { cn } from "~/utils/cn";
import { delocalizePath } from "~/utils/locale";

const POPUP_SEEN_KEY = "newsletter-popup-dismissed";

export function useShouldRenderNewsletterPopup() {
  const location = useLocation();
  const { newsletterPopupEnabled, newsletterPopupHomeOnly } =
    useThemeSettings<ThemeSettings>();
  const isHomePage = delocalizePath(location.pathname) === "/";
  return (
    newsletterPopupEnabled && (newsletterPopupHomeOnly ? isHomePage : true)
  );
}

export function NewsletterPopup() {
  const {
    newsletterPopupType = "popup",
    newsletterPopupDelay,
    newsletterPopupAllowDismiss,
    newsletterPopupImage,
    newsletterPopupImagePosition = "left",
    newsletterPopupHeading,
    newsletterPopupDescription,
    newsletterPopupButtonText,
    newsletterPopupPosition = "bottom-right",
  } = useThemeSettings<ThemeSettings>();

  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const fetcher = useFetcher<{ ok: boolean; error: string }>();
  const isDesignMode = useWeaverseStudioCheck();
  const { selectedThemeGroup } = useStudioSelection();
  const isSelected = selectedThemeGroup === newsletterSettings.group;
  // Closing a Studio-opened popup holds until the selection moves away.
  const [closedWhileSelected, setClosedWhileSelected] = useState(false);
  if (!isSelected && closedWhileSelected) {
    setClosedWhileSelected(false);
  }
  const isModal = newsletterPopupType === "modal";

  // Compute message and error from fetcher data
  const message = fetcher.data?.ok ? t("footer.newsletterSuccess") : "";
  const error =
    fetcher.data && !fetcher.data.ok
      ? fetcher.data.error || t("footer.newsletterError")
      : "";

  // Close popup after successful submission
  useEffect(() => {
    if (fetcher.data?.ok) {
      const timer = setTimeout(() => {
        setOpen(false);
        setClosedWhileSelected(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [fetcher.data]);

  // Initialize visitor-intent popup trigger once.
  useEffect(() => {
    if (isDesignMode) {
      return;
    }
    if (localStorage.getItem(POPUP_SEEN_KEY) === "true") {
      return;
    }
    // Defer the popup until the visitor first engages (scroll/pointer/key/
    // touch), then honor the configured delay. A newsletter popup that covers
    // the hero during the initial render is an intrusive interstitial: it hurts
    // perceived load (the popup becomes the last-painted content) and is poor
    // UX. Gating on first interaction mirrors the GTM defer in
    // custom-analytics.tsx and only shows the popup to engaged visitors.
    let timer: ReturnType<typeof setTimeout> | null = null;
    const intentEvents = ["pointerdown", "keydown", "touchstart", "scroll"];
    const controller = new AbortController();
    function start() {
      // First interaction wins: abort() drops the remaining intent listeners
      // so the timer is scheduled exactly once.
      controller.abort();
      timer = setTimeout(() => {
        localStorage.setItem(POPUP_SEEN_KEY, "true");
        setOpen(true);
      }, newsletterPopupDelay * 1000);
    }
    for (const event of intentEvents) {
      window.addEventListener(event, start, {
        passive: true,
        signal: controller.signal,
      });
    }
    return () => {
      controller.abort();
      if (timer) {
        window.clearTimeout(timer);
      }
    };
    // oxlint-disable-next-line react/exhaustive-deps -- design-mode guard only needs to run once
  }, []);

  return (
    <Dialog.Root
      open={(isSelected && !closedWhileSelected) || open}
      onOpenChange={(next) => {
        if (!next && isSelected) {
          setClosedWhileSelected(true);
        }
        setOpen(next);
      }}
      modal={isModal}
    >
      <Dialog.Portal>
        {isModal && (
          <Dialog.Overlay className="data-[state=open]:animate-fade-in fixed inset-0 z-50 bg-gray-900/50" />
        )}
        <Dialog.Content
          onCloseAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={!isModal ? (e) => e.preventDefault() : undefined}
          className={cn(
            "data-[state=open]:animate-slide-up fixed z-50",
            isModal
              ? "inset-0 flex items-center justify-center p-4 [--slide-up-from:20px]"
              : cn(
                  "p-8 [--slide-up-from:12px]",
                  newsletterPopupPosition === "top-left" && "top-0 left-0",
                  newsletterPopupPosition === "top-right" && "top-0 right-0",
                  newsletterPopupPosition === "bottom-left" &&
                    "bottom-0 left-0",
                  newsletterPopupPosition === "bottom-right" &&
                    "right-0 bottom-0",
                ),
          )}
          aria-describedby={undefined}
        >
          <ShopifyInboxOverlayGuard />
          <div
            {...getThemeElementProps(newsletterSettings.group)}
            className={cn(
              "relative w-full overflow-hidden rounded-lg bg-white",
              isModal
                ? cn("max-w-md", newsletterPopupImage && "lg:max-w-2xl")
                : cn(
                    "border border-gray-300 shadow-2xl",
                    newsletterPopupImage && "lg:max-w-lg",
                  ),
            )}
          >
            <VisuallyHidden.Root asChild>
              <Dialog.Title>{t("accessibility.newsletterSignup")}</Dialog.Title>
            </VisuallyHidden.Root>

            <Dialog.Close asChild>
              <button
                type="button"
                className="absolute top-3 right-3 z-10 flex h-7 w-7 items-center justify-center rounded-2xl border border-gray-300 bg-white/80 backdrop-blur transition-colors hover:bg-gray-100 focus-visible:outline-0"
                aria-label={t("accessibility.close")}
              >
                <Icon name="x" size={14} />
              </button>
            </Dialog.Close>

            <div
              className={cn(
                "flex",
                newsletterPopupImagePosition === "top"
                  ? "flex-col"
                  : "flex-col md:flex-row",
                newsletterPopupImagePosition === "right" &&
                  "md:flex-row-reverse",
              )}
            >
              {newsletterPopupImage && (
                <div
                  className={cn(
                    "relative",
                    newsletterPopupImagePosition === "top"
                      ? "h-48 w-full"
                      : "h-48 w-full md:h-auto md:w-1/2",
                    !isModal &&
                      newsletterPopupImagePosition === "top" &&
                      "h-36 lg:h-48",
                  )}
                >
                  <Image
                    data={newsletterPopupImage}
                    sizes={
                      isModal
                        ? "(max-width: 768px) 100vw, 50vw"
                        : "(max-width: 768px) 100vw, 25vw"
                    }
                  />
                </div>
              )}
              <div
                className={cn(
                  "flex flex-col justify-center p-6",
                  !isModal && "p-5",
                  newsletterPopupImage
                    ? newsletterPopupImagePosition === "top"
                      ? "w-full"
                      : "md:w-1/2"
                    : "w-full",
                )}
              >
                <h3
                  className={cn(
                    "mb-4 text-2xl font-medium",
                    !isModal && "mb-3 text-2xl",
                  )}
                >
                  {newsletterPopupHeading}
                </h3>
                <p className={cn("text-body-subtle mb-6", !isModal && "mb-4")}>
                  {newsletterPopupDescription}
                </p>

                <fetcher.Form
                  action="/api/klaviyo"
                  method="POST"
                  encType="multipart/form-data"
                  className="space-y-3"
                >
                  <input
                    name="email"
                    type="email"
                    required
                    placeholder={t("newsletter.popup.placeholder")}
                    className="w-full px-4 py-2.5"
                  />
                  <Button
                    type="submit"
                    className="w-full"
                    loading={fetcher.state === "submitting"}
                  >
                    {newsletterPopupButtonText}
                  </Button>
                </fetcher.Form>

                {error && (
                  <Banner variant="error" className="mt-4">
                    {error}
                  </Banner>
                )}
                {message && (
                  <Banner variant="success" className="mt-4">
                    {message}
                  </Banner>
                )}

                {newsletterPopupAllowDismiss && (
                  <button
                    type="button"
                    onClick={() => {
                      // A Studio preview must not dismiss the popup for the
                      // storefront in this browser.
                      if (!isDesignMode) {
                        localStorage.setItem(POPUP_SEEN_KEY, "true");
                      }
                      if (isSelected) {
                        setClosedWhileSelected(true);
                      }
                      setOpen(false);
                    }}
                    className="text-body-subtle hover:text-body mt-4 text-sm underline underline-offset-4"
                  >
                    {t("newsletter.popup.dontShowAgain")}
                  </button>
                )}
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
