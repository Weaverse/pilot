import type { Collection } from "@shopify/hydrogen/storefront-api-types";
import { createSchema, useTranslation } from "@weaverse/hydrogen/react-router";
import { useLoaderData } from "react-router";
import { variants } from "~/components/link";
import { type OverlayProps, overlayInputs } from "~/components/overlay";
import { Pagination } from "~/components/pagination";
import type { CollectionsQuery } from "~/routes/collections/list";
import type { ImageAspectRatio } from "~/types/others";
import { cn } from "~/utils/cn";
import { elementAttributes } from "~/utils/element-attributes";
import { getImageLoadingPriority } from "~/utils/image";
import { CollectionCard } from "./collection-card";

interface CollectionsItemsProps extends OverlayProps {
  prevButtonText: string;
  nextButtonText: string;
  imageAspectRatio: ImageAspectRatio;
  contentPosition: "over" | "below";
  collectionNameColor: string;
  showProductCount: boolean;
}

function CollectionsItems(props: CollectionsItemsProps) {
  const { collections } = useLoaderData<CollectionsQuery>();
  const { t } = useTranslation();
  const {
    prevButtonText,
    nextButtonText,
    imageAspectRatio,
    contentPosition,
    collectionNameColor,
    showProductCount,
    enableOverlay,
    overlayColor,
    overlayColorHover,
    overlayOpacity,
    ...rest
  } = props;
  return (
    <div {...elementAttributes(rest)}>
      <Pagination connection={collections}>
        {({
          nodes,
          isLoading,
          hasPreviousPage,
          hasNextPage,
          NextLink,
          PreviousLink,
        }) => (
          <div className="flex w-full flex-col items-center gap-8">
            {hasPreviousPage && (
              <PreviousLink
                className={cn("mx-auto", variants({ variant: "outline" }))}
              >
                {isLoading ? t("pagination.loading") : prevButtonText}
              </PreviousLink>
            )}
            <div className="grid w-full grid-cols-1 gap-x-6 gap-y-8 lg:grid-cols-2 lg:gap-y-12 xl:grid-cols-3">
              {nodes.map((collection, i) => (
                <CollectionCard
                  key={collection.id}
                  collection={collection as Collection}
                  imageAspectRatio={imageAspectRatio}
                  contentPosition={contentPosition}
                  collectionNameColor={collectionNameColor}
                  showProductCount={showProductCount}
                  loading={getImageLoadingPriority(i, 2)}
                  enableOverlay={enableOverlay}
                  overlayColor={overlayColor}
                  overlayColorHover={overlayColorHover}
                  overlayOpacity={overlayOpacity}
                />
              ))}
            </div>
            {hasNextPage && (
              <NextLink
                className={cn("mx-auto", variants({ variant: "outline" }))}
              >
                {isLoading ? t("pagination.loading") : nextButtonText}
              </NextLink>
            )}
          </div>
        )}
      </Pagination>
    </div>
  );
}

export default CollectionsItems;

export const schema = createSchema({
  type: "collections-items",
  title: "Collection items",
  settings: [
    {
      group: "Pagination",
      inputs: [
        {
          type: "text",
          name: "prevButtonText",
          label: "Previous button text",
          defaultValue: "Previous collections",
          placeholder: "Previous collections",
        },
        {
          type: "text",
          name: "nextButtonText",
          label: "Next button text",
          defaultValue: "Next collections",
          placeholder: "Next collections",
        },
      ],
    },
    {
      group: "Collection card",
      inputs: [
        {
          type: "select",
          name: "contentPosition",
          label: "Content position",
          defaultValue: "below",
          configs: {
            options: [
              { value: "over", label: "On top of image" },
              { value: "below", label: "Below image" },
            ],
          },
        },
        {
          type: "switch",
          name: "showProductCount",
          label: "Show product count",
          defaultValue: true,
        },
        {
          type: "select",
          name: "imageAspectRatio",
          label: "Image aspect ratio",
          defaultValue: "1/1",
          configs: {
            options: [
              { value: "adapt", label: "Adapt to image" },
              { value: "1/1", label: "Square (1/1)" },
              { value: "3/4", label: "Portrait (3/4)" },
              { value: "4/3", label: "Landscape (4/3)" },
              { value: "16/9", label: "Widescreen (16/9)" },
            ],
          },
          helpText:
            'Learn more about image <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/aspect-ratio" target="_blank" rel="noopener noreferrer">aspect ratio</a> property.',
        },
        {
          type: "color",
          name: "collectionNameColor",
          label: "Collection name color",
          defaultValue: "#fff",
          condition: (data) => data.contentPosition === "over",
        },
        {
          type: "heading",
          label: "Overlay",
        },
        ...overlayInputs,
      ],
    },
  ],
});
