import {
  cartQueries,
  createCartCookie,
  getCartId,
  gql,
} from "@shopify/hydrogen";
import type { LoaderFunctionArgs } from "react-router";
import { redirect } from "react-router";
import type { Storefront } from "~/.server/storefront";
import { CACHE_NONE } from "~/utils/cache";
import { appendForwardedAttribution } from "~/utils/checkout-attribution";
import { getRequestUrl } from "~/utils/request-url";

const CART_QUANTITY_QUERY = gql(`
  query PilotCartQuantity(
    $cartId: ID!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    cart(id: $cartId) {
      totalQuantity
    }
  }
`);

/**
 * Whether the shopper already has a cart the link must not replace. A cart
 * that can't be read counts as one: losing it can't be undone.
 */
async function hasCartToKeep(request: Request, storefront: Storefront) {
  const cartId = getCartId(request);
  if (!cartId) return false;
  try {
    const { data, errors } = await storefront.graphql(CART_QUANTITY_QUERY, {
      variables: { cartId },
      cache: CACHE_NONE,
    });
    if (errors?.length) return true;
    // Only a clear answer lets the cart go: Shopify no longer has it, or it is
    // empty.
    return data?.cart !== null && data?.cart?.totalQuantity !== 0;
  } catch {
    return true;
  }
}

/**
 * Automatically creates a new cart based on the URL and redirects straight to checkout.
 * Expected URL structure:
 * ```ts
 * /cart/<variant_id>:<quantity>
 *
 * ```
 * More than one `<variant_id>:<quantity>` separated by a comma, can be supplied in the URL, for
 * carts with more than one product variant.
 *
 * This route serves permalinks with and without a market prefix, creating the
 * cart in that market. Hydrogen answers only the unprefixed ones that carry a
 * `payment` param, such as the Shop Pay button's (see `server.ts`).
 *
 * The link's cart becomes the shopper's cart only when they have nothing in
 * theirs. Otherwise it is used for this checkout alone, and their own cart is
 * still there when they come back.
 *
 * @param `?discount` an optional discount code to apply to the cart
 * @example
 * Example path creating a cart with two product variants, different quantities, and a discount code:
 * ```ts
 * /cart/41007289663544:1,41007289696312:2?discount=HYDROBOARD
 *
 * ```
 * @preserve
 */
export async function loader({ request, context, params }: LoaderFunctionArgs) {
  const { storefront } = context;
  const { lines } = params;
  const linesMap = (lines ?? "").split(",").map((line) => {
    const lineDetails = line.split(":");
    const variantId = lineDetails[0];
    const quantity = Number.parseInt(lineDetails[1], 10);

    return {
      merchandiseId: `gid://shopify/ProductVariant/${variantId}`,
      quantity,
    };
  });

  const url = getRequestUrl(request);
  const discount = url.searchParams.get("discount");

  //! create a cart
  const customerAccessToken = await context.customerAccount
    .getAccessToken()
    .catch(() => undefined);
  const [result, keepsCart] = await Promise.all([
    storefront.graphql(cartQueries.cartCreate, {
      variables: {
        input: {
          lines: linesMap,
          discountCodes: discount ? [discount] : [],
          buyerIdentity: {
            countryCode: storefront.locale.country,
            // Classic Hydrogen's `cart.create` attached the signed-in
            // customer, so checkout knows them.
            customerAccessToken,
          },
        },
      },
    }),
    hasCartToKeep(request, storefront),
  ]);
  const payload = result.data?.cartCreate;
  const cartResult = payload?.cart;

  if (result.errors?.length || !cartResult) {
    throw new Response("Link may be expired. Try checking the URL.", {
      status: 410,
    });
  }

  const headers = new Headers();
  if (!keepsCart) {
    headers.set("Set-Cookie", createCartCookie(cartResult.id));
  }

  //! redirect to checkout
  if (cartResult.checkoutUrl) {
    // Forward ad-attribution params (gclid, fbclid, utm_*, …) from the
    // storefront URL to the checkout URL so Shopify's built-in tracking
    // on the checkout subdomain sees the same last-click identifiers.
    // Without this, every paid-ad Buy-now order lands on checkout with
    // organic / direct attribution. No-op when no such params are
    // present on the incoming URL.
    return redirect(
      appendForwardedAttribution(cartResult.checkoutUrl, url.search),
      { headers },
    );
  }
  throw new Error("No checkout URL found");
}

export default function Component() {
  return null;
}
