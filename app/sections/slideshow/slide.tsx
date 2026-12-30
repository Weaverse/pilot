import {
  createSchema,
  type WeaverseComponentProps,
  IMAGES_PLACEHOLDERS,
} from "@weaverse/hydrogen/react-router";
import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import { useContext, useEffect, useState } from "react";
import { backgroundInputs } from "~/components/background-image";
import { overlayInputs } from "~/components/overlay";
import type { OverlayAndBackgroundProps } from "~/components/overlay-and-background";
import { OverlayAndBackground } from "~/components/overlay-and-background";
import { layoutInputs } from "~/components/section";
import { elementAttributes } from "~/utils/element-attributes";
import { EagerSlideContext } from "./index";

const variants = cva("flex h-full w-full flex-col [&_.paragraph]:mx-[unset]", {
  variants: {
    width: {
      full: "",
      stretch: "px-3 md:px-10 lg:px-16",
      fixed: "mx-auto max-w-(--page-width) px-3 md:px-10 lg:px-16",
    },
    verticalPadding: {
      none: "",
      small: "py-4 md:py-6 lg:py-8",
      medium: "py-8 md:py-12 lg:py-16",
      large: "py-12 md:py-24 lg:py-32",
    },
    gap: {
      0: "",
      4: "space-y-1",
      8: "space-y-2",
      12: "space-y-3",
      16: "space-y-4",
      20: "space-y-5",
      24: "space-y-3 lg:space-y-6",
      28: "space-y-3.5 lg:space-y-7",
      32: "space-y-4 lg:space-y-8",
      36: "space-y-4 lg:space-y-9",
      40: "space-y-5 lg:space-y-10",
      44: "space-y-5 lg:space-y-11",
      48: "space-y-6 lg:space-y-12",
      52: "space-y-6 lg:space-y-[52px]",
      56: "space-y-7 lg:space-y-14",
      60: "space-y-7 lg:space-y-[60px]",
    },
    contentPosition: {
      "top left": "items-start justify-start [&_.paragraph]:text-left",
      "top center": "items-center justify-start [&_.paragraph]:text-center",
      "top right": "items-end justify-start [&_.paragraph]:text-right",
      "center left": "items-start justify-center [&_.paragraph]:text-left",
      "center center": "items-center justify-center [&_.paragraph]:text-center",
      "center right": "items-end justify-center [&_.paragraph]:text-right",
      "bottom left": "items-start justify-end [&_.paragraph]:text-left",
      "bottom center": "items-center justify-end [&_.paragraph]:text-center",
      "bottom right": "items-end justify-end [&_.paragraph]:text-right",
    },
  },
  defaultVariants: {
    contentPosition: "bottom left",
  },
});

export interface SlideProps
  extends
    VariantProps<typeof variants>,
    WeaverseComponentProps,
    OverlayAndBackgroundProps {
  backgroundColor: string;
}

/**
 * Non-first slides are invisible on first paint (fade effect = opacity 0,
 * slide effect = translated off-screen), yet their full-bleed background is
 * still treated as "in viewport" by native lazy-loading and fetched
 * immediately — ~230KB of off-screen imagery competing with the LCP slide.
 * Defer those backgrounds to the first idle callback: they paint while the
 * slide is still hidden, so the carousel fade/autoplay never reveals a gap.
 */
function useDeferredBackground(immediate: boolean) {
  let [ready, setReady] = useState(immediate);
  useEffect(() => {
    if (immediate) {
      setReady(true);
      return;
    }
    if (typeof window.requestIdleCallback === "function") {
      let id = window.requestIdleCallback(() => setReady(true), {
        timeout: 2000,
      });
      return () => window.cancelIdleCallback?.(id);
    }
    let id = window.setTimeout(() => setReady(true), 1000);
    return () => window.clearTimeout(id);
  }, [immediate]);
  return ready;
}

export default function Slide(props: SlideProps) {
  const {
    contentPosition,
    width,
    gap,
    verticalPadding,
    backgroundColor,
    backgroundImage,
    loading,
    enableOverlay,
    overlayOpacity,
    overlayColor,
    overlayColorHover,
    backgroundFit,
    backgroundPosition,
    children,
    ...rest
  } = props;
  // First slide loads its background eagerly (LCP); the rest defer to idle so
  // their off-screen full-bleed images don't compete with the LCP fetch.
  const eagerSlide = useContext(EagerSlideContext);
  let showBackground = useDeferredBackground(eagerSlide);
  return (
    <div {...elementAttributes(rest)} className="h-full w-full">
      <OverlayAndBackground
        backgroundImage={showBackground ? backgroundImage : undefined}
        backgroundFit={backgroundFit}
        backgroundPosition={backgroundPosition}
        loading={eagerSlide ? "eager" : loading}
        enableOverlay={enableOverlay}
        overlayOpacity={overlayOpacity}
        overlayColor={overlayColor}
        overlayColorHover={overlayColorHover}
      />
      <div
        className={variants({ contentPosition, width, gap, verticalPadding })}
      >
        {children}
      </div>
    </div>
  );
}

export const schema = createSchema({
  title: "Slide",
  type: "slideshow-slide",
  childTypes: ["subheading", "heading", "paragraph", "button"],
  settings: [
    {
      group: "Slide",
      inputs: [
        {
          type: "position",
          label: "Content position",
          name: "contentPosition",
          defaultValue: "center center",
        },
        ...layoutInputs.filter((inp) => inp.name !== "divider"),
      ],
    },
    {
      group: "Background",
      inputs: backgroundInputs.filter((inp) =>
        ["backgroundImage", "backgroundFit", "backgroundPosition"].includes(
          inp.name as string,
        ),
      ),
    },
    { group: "Overlay", inputs: overlayInputs },
  ],
  presets: {
    verticalPadding: "large",
    contentPosition: "center center",
    backgroundImage: IMAGES_PLACEHOLDERS.banner_1,
    backgroundFit: "cover",
    enableOverlay: true,
    overlayOpacity: 50,
    children: [
      {
        type: "subheading",
        content: "Subheading",
        color: "#fff",
      },
      {
        type: "heading",
        content: "Slide with text overlay",
        color: "#fff",
        size: "scale",
        minSize: 16,
        maxSize: 56,
      },
      {
        type: "paragraph",
        content:
          "Use this text to share information about your brand with your customers. Describe a product, share announcements, or welcome customers to your store.",
        color: "#fff",
      },
      {
        type: "button",
        content: "Shop all",
        variant: "custom",
        backgroundColor: "#00000000",
        textColor: "#fff",
        borderColor: "#fff",
        backgroundColorHover: "#fff",
        textColorHover: "#000",
        borderColorHover: "#fff",
      },
    ],
  },
});
