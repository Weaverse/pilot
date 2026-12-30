import {
  createSchema,
  type WeaverseComponentProps,
  IMAGES_PLACEHOLDERS,
  type WeaverseImage,
} from "@weaverse/hydrogen/react-router";
import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import { BackgroundImage } from "~/components/background-image";
import type { OverlayProps } from "~/components/overlay";
import { Overlay, overlayInputs } from "~/components/overlay";
import { ScrollReveal } from "~/components/scroll-reveal";
import { cn } from "~/utils/cn";
import { elementAttributes } from "~/utils/element-attributes";

const variants = cva(
  [
    "promotion-grid-item",
    "group/overlay",
    "relative flex aspect-square flex-col gap-4 overflow-hidden rounded-md p-4",
    "[&_.paragraph]:mx-[unset]",
  ],
  {
    variants: {
      contentPosition: {
        "top left": "items-start justify-start [&_.paragraph]:text-left",
        "top center": "items-center justify-start [&_.paragraph]:text-center",
        "top right": "items-end justify-start [&_.paragraph]:text-right",
        "center left": "items-start justify-center [&_.paragraph]:text-left",
        "center center":
          "items-center justify-center [&_.paragraph]:text-center",
        "center right": "items-end justify-center [&_.paragraph]:text-right",
        "bottom left": "items-start justify-end [&_.paragraph]:text-left",
        "bottom center": "items-center justify-end [&_.paragraph]:text-center",
        "bottom right": "items-end justify-end [&_.paragraph]:text-right",
      },
    },
  },
);

interface PromotionItemProps
  extends VariantProps<typeof variants>, WeaverseComponentProps, OverlayProps {
  backgroundImage: WeaverseImage | string;
  tileSize: "small" | "wide" | "tall" | "large";
}

function PromotionGridItem(props: PromotionItemProps) {
  const {
    contentPosition,
    backgroundImage,
    tileSize,
    children,
    enableOverlay,
    overlayColor,
    overlayColorHover,
    overlayOpacity,
    ...rest
  } = props;
  return (
    <ScrollReveal
      animation="clip-up"
      {...elementAttributes(rest)}
      className={cn(variants({ contentPosition }))}
      data-tile={tileSize}
    >
      <BackgroundImage backgroundImage={backgroundImage} />
      <Overlay
        enableOverlay={enableOverlay}
        overlayColor={overlayColor}
        overlayColorHover={overlayColorHover}
        overlayOpacity={overlayOpacity}
      />
      {children}
    </ScrollReveal>
  );
}

export default PromotionGridItem;

export const schema = createSchema({
  type: "promotion-grid-item",
  title: "Promotion",
  settings: [
    {
      group: "Layout",
      inputs: [
        {
          type: "position",
          label: "Content position",
          name: "contentPosition",
          defaultValue: "center center",
        },
        {
          type: "select",
          name: "tileSize",
          label: "Tile size",
          configs: {
            options: [
              { value: "small", label: "Small (1x1)" },
              { value: "wide", label: "Wide (2x1)" },
              { value: "tall", label: "Tall (1x2)" },
              { value: "large", label: "Large (2x2)" },
            ],
          },
          defaultValue: "small",
          helpText: "Used by the Bento grid size.",
        },
      ],
    },
    {
      group: "Background",
      inputs: [
        {
          type: "image",
          name: "backgroundImage",
          label: "Background image",
        },
        {
          type: "heading",
          label: "Overlay",
        },
        ...overlayInputs,
      ],
    },
  ],
  childTypes: ["subheading", "heading", "paragraph", "promotion-item--buttons"],
  presets: {
    contentPosition: "bottom right",
    backgroundImage: IMAGES_PLACEHOLDERS.collection_3,
    enableOverlay: true,
    overlayColor: "#0c0c0c",
    overlayOpacity: 20,
    children: [
      {
        type: "heading",
        content: "Announce your promotion",
      },
      {
        type: "paragraph",
        content:
          "Include the smaller details of your promotion in text below the title.",
      },
      {
        type: "promotion-item--buttons",
        children: [
          {
            type: "button",
            content: "Shop now",
          },
        ],
      },
    ],
  },
});
