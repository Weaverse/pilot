import type { SelectedOption } from "@shopify/hydrogen";
import type { Storefront } from "~/.server/storefront";
import type { ProductFormData } from "~/components/product/product-form";
import { PRODUCT_QUERY, VARIANT_OPTIONS_QUERY } from "~/graphql/queries";
import { CACHE_DEFAULT } from "~/utils/cache";
import { hasOnlyDefaultVariant } from "~/utils/product";
import {
  findClosestVariant,
  getRequestedOptions,
  hasRequestedOptions,
  type VariantCandidate,
} from "~/utils/requested-variant";
import { unwrapStorefront } from "~/utils/storefront";

/**
 * `product` on the variant its link asks for.
 *
 * `selectedOrFirstAvailableVariant` only matches a complete set of options. For
 * `?Color=Black` alone, or a combination that doesn't exist, Shopify answers
 * with the product's first available variant, whatever its color. Only then
 * does this look through the variants and load the product again on the
 * closest one; every other link costs no extra request.
 *
 * `isRequestedVariantMissing` is true when the variant shown lacks a requested
 * option, so the page can say that it shows another one.
 */
export async function selectRequestedVariant({
  storefront,
  product,
  selectedOptions,
}: {
  storefront: Storefront;
  product: ProductFormData;
  selectedOptions: SelectedOption[];
}): Promise<{ product: ProductFormData; isRequestedVariantMissing: boolean }> {
  const shown = product.selectedOrFirstAvailableVariant;
  const requested = getRequestedOptions(
    selectedOptions,
    product.options.map(({ name }) => name),
  );
  if (
    !shown ||
    requested.length === 0 ||
    hasRequestedOptions(shown, requested) ||
    hasOnlyDefaultVariant(product.options, shown.title)
  ) {
    return { product, isRequestedVariantMissing: false };
  }

  try {
    const variants = await getVariantOptions(storefront, product.handle);
    const closest = findClosestVariant(variants, requested);
    let selected = product;
    if (closest && !hasRequestedOptions(shown, closest.selectedOptions)) {
      const { product: reloaded } = unwrapStorefront(
        await storefront.graphql(PRODUCT_QUERY, {
          variables: {
            handle: product.handle,
            selectedOptions: closest.selectedOptions,
          },
          cache: CACHE_DEFAULT,
        }),
      );
      selected = reloaded ?? product;
    }
    // Asked of the variant on the page: the two queries are cached apart, so
    // the list may still hold a variant that the product no longer has.
    const variant = selected.selectedOrFirstAvailableVariant;
    return {
      product: selected,
      isRequestedVariantMissing: !(
        variant && hasRequestedOptions(variant, requested)
      ),
    };
  } catch (error) {
    // The product itself loaded: show it, and say it isn't what was asked for.
    console.error("Failed to find the requested variant", error);
    return { product, isRequestedVariantMissing: true };
  }
}

/** Every variant's options and availability, in the product's order. */
async function getVariantOptions(storefront: Storefront, handle: string) {
  const variants: VariantCandidate[] = [];
  let after: string | null = null;
  do {
    const page: VariantOptionsPage = unwrapStorefront(
      await storefront.graphql(VARIANT_OPTIONS_QUERY, {
        variables: { handle, after },
        cache: CACHE_DEFAULT,
      }),
    ).product?.variants;
    variants.push(...(page?.nodes ?? []));
    after = page?.pageInfo.hasNextPage
      ? (page.pageInfo.endCursor ?? null)
      : null;
  } while (after);
  return variants;
}

type VariantOptionsPage =
  | {
      nodes: VariantCandidate[];
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
    }
  | undefined;
