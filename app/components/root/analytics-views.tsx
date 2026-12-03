import {
  type AnalyticsCart,
  AnalyticsEvent,
  type CollectionViewPayload,
  type ProductPayload,
  type SearchViewPayload,
} from "@shopify/hydrogen";
import { useCartAnalytics } from "@shopify/hydrogen/react";
import { useEffect } from "react";
import { useLocation } from "react-router";
import type { CartData } from "~/components/cart/cart-store";

/**
 * Route-level analytics events, published to the analytics bus that
 * `<ShopifyScripts>` creates (`window.Shopify.analytics`).
 *
 * They replace classic Hydrogen's `<Analytics.ProductView>`,
 * `<Analytics.CollectionView>`, `<Analytics.SearchView>` and
 * `<Analytics.CartView>`. Every consumer (Shopify, GTM) receives them through
 * a bus destination, gated by consent.
 */

/**
 * Publishes once per `key`: again when the key changes, not on every render
 * or `publish` identity change. Page and cart views key on the URL; product,
 * collection and search views key on what they describe, so variant, filter,
 * sort and pagination changes don't count as new views (Hydrogen's analytics
 * guidance).
 */
function usePublishOnChange(key: string, publish: () => void, ready = true) {
  // oxlint-disable-next-line react/exhaustive-deps
  useEffect(() => {
    if (ready) publish();
  }, [key, ready]);
}

function useLocationKey() {
  const { pathname, search } = useLocation();
  return pathname + search;
}

function getBus() {
  return typeof window === "undefined" ? undefined : window.Shopify?.analytics;
}

/**
 * Shopify's Standard Events module, the one Hydrogen's `<ShopifyScripts>`
 * imports for `shopify:page:view`. Apps listen for these DOM events on
 * `document`, not for analytics bus events, so the route views dispatch both.
 */
const STANDARD_EVENTS_URL =
  "https://cdn.shopify.com/storefront/standard-events.js";

type StandardEventName = "ProductViewEvent" | "CollectionViewEvent";
type StandardEventsModule = Partial<
  Record<StandardEventName, new (payload: object) => Event>
>;

let standardEvents: Promise<StandardEventsModule | undefined> | undefined;

function dispatchStandardEvent(name: StandardEventName, payload: object) {
  standardEvents ??= import(/* @vite-ignore */ STANDARD_EVENTS_URL).catch(
    () => undefined,
  );
  void standardEvents.then((events) => {
    const StandardEvent = events?.[name];
    if (StandardEvent) document.dispatchEvent(new StandardEvent(payload));
  });
}

type SelectedOptions = { name: string; value: string }[];

/** `shopify:product:view` payload (Standard Events' `ProductViewPayload`). */
export type ProductViewEventPayload = {
  context: "page";
  selectedOptions: SelectedOptions;
  product: {
    id: string;
    title: string;
    handle: string;
    selectedVariant: {
      id: string;
      title: string;
      availableForSale: boolean;
      price: { amount: string; currencyCode: string };
      selectedOptions: SelectedOptions;
    } | null;
  };
};

export function ProductView({
  products,
  standardEvent,
}: {
  products: ProductPayload[];
  standardEvent: ProductViewEventPayload;
}) {
  usePublishOnChange(
    standardEvent.product.id,
    () => {
      getBus()?.publish(AnalyticsEvent.PRODUCT_VIEWED, { products });
      dispatchStandardEvent("ProductViewEvent", standardEvent);
    },
    products.length > 0,
  );
  return null;
}

/**
 * The collection's product count for `shopify:collection:view`, as Liquid's
 * `collection.products_count` reports it: products matching the active
 * filters. The Storefront API has no count field, so it is the sum of the
 * availability filter's value counts (in stock + out of stock), or only the
 * active ones when the shopper filters by availability: a facet's counts
 * don't narrow to its own selection. Without that filter, it falls back to
 * the products loaded on this page.
 */
export function collectionProductsCount(
  products: {
    filters: { id: string; values: { count: number; input: unknown }[] }[];
    nodes: unknown[];
  },
  activeFilters: { available?: boolean }[] = [],
): number {
  const availability = products.filters.find(
    (filter) => filter.id === "filter.v.availability",
  );
  if (!availability) return products.nodes.length;
  const active = activeFilters.flatMap((filter) =>
    filter.available === undefined ? [] : [filter.available],
  );
  return availability.values
    .filter((value) => {
      if (active.length === 0) return true;
      const input: { available?: boolean } = JSON.parse(String(value.input));
      return input.available !== undefined && active.includes(input.available);
    })
    .reduce((sum, value) => sum + value.count, 0);
}

export function CollectionView({
  collection,
  productsCount,
}: Pick<CollectionViewPayload, "collection"> & { productsCount: number }) {
  usePublishOnChange(collection.handle, () => {
    getBus()?.publish(AnalyticsEvent.COLLECTION_VIEWED, { collection });
    dispatchStandardEvent("CollectionViewEvent", {
      collection: { ...collection, productsCount },
    });
  });
  return null;
}

export function SearchView({
  searchTerm,
  searchResults,
}: Pick<SearchViewPayload, "searchTerm" | "searchResults">) {
  usePublishOnChange(
    searchTerm,
    () =>
      getBus()?.publish(AnalyticsEvent.SEARCH_VIEWED, {
        searchTerm,
        searchResults,
      }),
    searchTerm.trim() !== "",
  );
  return null;
}

/**
 * The analytics bus's cart shape from the cart store's. Optimistic lines,
 * which lack the product fields Shopify analytics needs, are left out; a cart
 * without an `id` (empty) is `null`.
 */
export function toAnalyticsCart(cart: CartData | null): AnalyticsCart | null {
  if (!cart?.id) return null;
  return {
    id: cart.id,
    updatedAt: cart.updatedAt ?? new Date().toISOString(),
    cost: cart.cost,
    lines: {
      nodes: cart.lines.nodes.flatMap((line) => {
        const merchandise = line.merchandise;
        const product = merchandise?.product;
        if (!merchandise?.id || !product?.id) return [];
        return [
          {
            id: line.id,
            quantity: line.quantity,
            merchandise: {
              id: merchandise.id,
              title: merchandise.title ?? product.title,
              sku: merchandise.sku ?? null,
              price: line.cost.amountPerQuantity,
              product: {
                id: product.id,
                title: product.title,
                vendor: product.vendor ?? "",
                productType: product.productType ?? undefined,
                handle: product.handle,
              },
            },
          },
        ];
      }),
    },
  };
}

/**
 * Publishes `cart_viewed` when the cart is shown and the cart store has
 * loaded (`ready`): once per visit on the cart page, and on each opening of
 * the drawer, whose `ready` turns false when it closes. An empty cart
 * publishes `cart: null`, as classic Hydrogen's `<Analytics.CartView>` did
 * for every resolved cart.
 */
export function CartView({
  cart,
  ready,
}: {
  cart: CartData | null;
  ready: boolean;
}) {
  const locationKey = useLocationKey();
  usePublishOnChange(
    locationKey,
    () =>
      getBus()?.publish(AnalyticsEvent.CART_VIEWED, {
        cart: toAnalyticsCart(cart),
      }),
    ready,
  );
  return null;
}

/** Publishes `page_viewed` on load and on every pathname/search change. */
export function PageView() {
  const locationKey = useLocationKey();
  usePublishOnChange(locationKey, () =>
    getBus()?.publish(AnalyticsEvent.PAGE_VIEWED),
  );
  return null;
}

/**
 * Publishes `cart_updated`, `product_added_to_cart` and
 * `product_removed_from_cart` from confirmed cart store changes. Render once,
 * inside `CartProvider`, after `<ShopifyScripts>` (the hook throws without
 * the bus).
 */
export function CartAnalytics() {
  useCartAnalytics();
  return null;
}
