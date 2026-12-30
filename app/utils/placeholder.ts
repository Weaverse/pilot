import {
  IMAGES_PLACEHOLDERS,
  type WeaverseImage,
} from "@weaverse/hydrogen/react-router";

/**
 * An image setting's value as image data, or the placeholder when no image is
 * selected. A section must not show another store's image or nothing at all in
 * a slot made for an image.
 */
export function imageOrPlaceholder(
  image: WeaverseImage | string | null | undefined,
  placeholder: string = IMAGES_PLACEHOLDERS.image,
): Partial<WeaverseImage> {
  if (image && typeof image === "object" && image.url) {
    return image;
  }
  const url = typeof image === "string" && image ? image : placeholder;
  return { url, altText: "" };
}

const PRODUCT_PLACEHOLDERS = [
  IMAGES_PLACEHOLDERS.product_1,
  IMAGES_PLACEHOLDERS.product_2,
  IMAGES_PLACEHOLDERS.product_3,
  IMAGES_PLACEHOLDERS.product_4,
  IMAGES_PLACEHOLDERS.product_5,
  IMAGES_PLACEHOLDERS.product_6,
];

/** What a section shows in place of a product that isn't selected. */
export const PLACEHOLDER_PRODUCTS = PRODUCT_PLACEHOLDERS.map((image) => ({
  image,
  title: "Product title",
  price: "$99",
}));

export type PlaceholderProduct = (typeof PLACEHOLDER_PRODUCTS)[number];
