import type { CartDataFromHandlers } from "@shopify/hydrogen";
import { createCartComponents } from "@shopify/hydrogen/react";
import type { cartHandlers } from "~/.server/cart";
import { createCartRequestQueue } from "~/utils/cart-request-queue";

/** The cart as Pilot's cart query returns it (Hydrogen's fields + `CartFragment`). */
export type CartData = CartDataFromHandlers<typeof cartHandlers>;
export type CartLineData = CartData["lines"]["nodes"][number];

// Hydrogen sends cart changes with the global `fetch` and has no option for
// another one, so the queue wraps it. Every other request passes through.
const cartRequests =
  typeof window === "undefined"
    ? null
    : createCartRequestQueue(window.fetch.bind(window));
if (cartRequests) {
  window.fetch = cartRequests.fetch;
}

/**
 * For code that leaves the page and depends on the cart: resolves when the cart
 * changes made so far are saved. Returns `null` when there are none.
 */
export function whenCartChangesSettle() {
  return cartRequests?.whenSettled() ?? null;
}

/**
 * Hydrogen's cart store bindings, typed with Pilot's cart fragment.
 *
 * `CartProvider` is rendered once in `app/root.tsx` without server
 * `initialData`, so documents stay anonymous and full-page cacheable; the
 * store loads `/api/cart` after hydration.
 */
export const {
  CartProvider,
  useCart,
  useSuspenseCart,
  useOptionalCart,
  useCartActions,
  useCartForm,
} = createCartComponents<typeof cartHandlers>();
