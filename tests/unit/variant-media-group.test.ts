import { expect, test } from "@playwright/test";
import { getVariantGroupedMedia } from "../../app/components/product-media/variant-media-group";

type Params = Parameters<typeof getVariantGroupedMedia>[0];

const allMedia = ["vest_black.webp", "vest_bone.webp", "size-chart.webp"].map(
  (file) => ({
    id: file,
    mediaContentType: "IMAGE",
    previewImage: { url: `https://cdn.shopify.com/${file}` },
  }),
);

function groupedIds(optionName: string) {
  const { media } = getVariantGroupedMedia({
    allMedia,
    selectedVariant: {
      selectedOptions: [{ name: optionName, value: "Black" }],
    },
    product: {
      options: [
        {
          name: optionName,
          optionValues: [{ name: "Black" }, { name: "Bone" }],
        },
      ],
    },
    groupByOption: "Color",
  } as unknown as Params);
  return media.map(({ id }) => id);
}

test("media stays grouped when the option name is translated", () => {
  const black = ["vest_black.webp", "size-chart.webp"];
  expect(groupedIds("Color")).toEqual(black);
  expect(groupedIds("颜色")).toEqual(black);
  expect(groupedIds("Material")).toHaveLength(allMedia.length);
});
