import {
  createSchema,
  IMAGES_PLACEHOLDERS,
} from "@weaverse/hydrogen/react-router";
import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import { backgroundInputs } from "~/components/background-image";
import { overlayInputs } from "~/components/overlay";
import type { SectionProps } from "~/components/section";
import { layoutInputs, Section } from "~/components/section";

interface PromotionGridProps
  extends VariantProps<typeof variants>, Omit<SectionProps, "gap"> {}

const variants = cva("flex flex-col sm:grid", {
  variants: {
    gridSize: {
      "2x2": "sm:grid-cols-2 sm:[&_.promotion-grid-item]:p-16",
      "3x3": "sm:grid-cols-3 sm:[&_.promotion-grid-item]:p-12",
      "4x4": "sm:grid-cols-4 sm:[&_.promotion-grid-item]:p-8",
      // Mixed tile sizes (`tileSize` on each item) packed densely.
      bento: [
        "grid-flow-dense sm:auto-rows-[16rem] sm:grid-cols-2 lg:auto-rows-[18rem] lg:grid-cols-4",
        "sm:[&_.promotion-grid-item]:aspect-auto sm:[&_.promotion-grid-item]:p-8",
        "sm:[&_[data-tile=large]]:col-span-2 sm:[&_[data-tile=large]]:row-span-2",
        "sm:[&_[data-tile=tall]]:row-span-2 sm:[&_[data-tile=wide]]:col-span-2",
        "[&_.promotion-grid-item_img]:transition-transform [&_.promotion-grid-item_img]:duration-700 [&_.promotion-grid-item:hover_img]:scale-105",
      ],
    },
    gap: {
      0: "",
      4: "gap-1",
      8: "gap-2",
      12: "gap-3",
      16: "gap-4",
      20: "gap-5",
      24: "gap-3 lg:gap-6",
      28: "gap-3.5 lg:gap-7",
      32: "gap-4 lg:gap-8",
      36: "gap-4 lg:gap-9",
      40: "gap-5 lg:gap-10",
      44: "gap-5 lg:gap-11",
      48: "gap-6 lg:gap-12",
      52: "gap-6 lg:gap-13",
      56: "gap-7 lg:gap-14",
      60: "gap-7 lg:gap-15",
    },
  },
  defaultVariants: {
    gridSize: "2x2",
    gap: 20,
  },
});

function PromotionGrid(props: PromotionGridProps) {
  const { children, gridSize, gap, ...rest } = props;
  return (
    <Section {...rest} containerClassName={variants({ gridSize, gap })}>
      {children}
    </Section>
  );
}

export default PromotionGrid;

export const schema = createSchema({
  type: "promotion-grid",
  title: "Promotion grid",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0728/0410/6547/files/promotion-grid.v1.webp?v=1797395912",
  settings: [
    {
      group: "Grid",
      inputs: [
        {
          type: "toggle-group",
          name: "gridSize",
          label: "Grid size",
          configs: {
            options: [
              { value: "2x2", label: "2x2" },
              { value: "3x3", label: "3x3" },
              { value: "4x4", label: "4x4" },
              { value: "bento", label: "Bento" },
            ],
          },
          defaultValue: "2x2",
          helpText: "Bento mixes tile sizes: set each promotion's tile size.",
        },
        {
          type: "range",
          name: "gap",
          label: "Items gap",
          configs: {
            min: 0,
            max: 60,
            step: 4,
            unit: "px",
          },
          defaultValue: 20,
        },
      ],
    },
    {
      group: "Layout",
      inputs: layoutInputs.filter((input) => input.name !== "gap"),
    },
    { group: "Background", inputs: backgroundInputs },
    { group: "Overlay", inputs: overlayInputs },
  ],
  childTypes: ["promotion-grid-item"],
  presets: {
    gridSize: "2x2",
    gap: 20,
    children: [
      {
        type: "promotion-grid-item",
        contentPosition: "top left",
        backgroundImage: IMAGES_PLACEHOLDERS.collection_1,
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
                text: "Shop now",
              },
            ],
          },
        ],
      },
      {
        type: "promotion-grid-item",
        contentPosition: "bottom right",
        backgroundImage: IMAGES_PLACEHOLDERS.collection_2,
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
                text: "Shop promotion",
              },
            ],
          },
        ],
      },
    ],
  },
});
