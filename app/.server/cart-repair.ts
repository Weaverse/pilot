import { gql } from "@shopify/hydrogen";
import type { Storefront } from "~/.server/storefront";
import { CACHE_NONE } from "~/utils/cache";

/**
 * Recovers a cart that holds a deleted or unpublished product.
 *
 * Shopify answers `null` for `ProductVariant.product` of such a line, although
 * the field is non-nullable, and that fails the whole cart query: the cart
 * looks empty and every change to it fails until the shopper gets a new cart
 * (Weaverse/pilot#166). Removing the dead lines is the only way out that keeps
 * the rest of the cart.
 */

/** Line and variant IDs only: selecting `product` is what fails the cart. */
const CART_VARIANT_IDS_QUERY = gql(`
  query PilotCartVariantIds(
    $cartId: ID!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    cart(id: $cartId) {
      buyerIdentity {
        countryCode
      }
      lines(first: 250) {
        nodes {
          id
          merchandise {
            ... on ProductVariant {
              id
              components(first: 10) {
                nodes {
                  productVariant {
                    id
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`);

/**
 * `nodes` is nullable per ID, so a dead variant doesn't fail the others.
 *
 * Asked for the cart's own country, not the page's: a product sold in only one
 * of them would look deleted. Hence `$buyerCountry`: the storefront client
 * fills in `$country` itself.
 */
const VARIANT_PRODUCTS_QUERY = gql(`
  query PilotVariantProducts(
    $ids: [ID!]!
    $buyerCountry: CountryCode
  ) @inContext(country: $buyerCountry) {
    nodes(ids: $ids) {
      ... on ProductVariant {
        id
        product {
          id
        }
      }
    }
  }
`);

const CART_LINES_REMOVE = gql(`
  mutation PilotCartDeadLinesRemove(
    $cartId: ID!
    $lineIds: [ID!]!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
      userErrors {
        code
        field
        message
      }
    }
  }
`);

/** Shopify's limit for one `nodes` call. */
const MAX_NODE_IDS = 250;

type GraphqlError = { message: string };

/**
 * Shopify's error for a field that must not be null but is. Anything else (a
 * rate limit, a timeout, an outage) says nothing about the cart's lines.
 */
function isNullFieldError({ message }: GraphqlError) {
  return /non-nullable field/i.test(message);
}

/** The same error for a variant's product: the one that proves it is gone. */
function isMissingProductError({ message }: GraphqlError) {
  return /non-nullable field ProductVariant\.product\b/i.test(message);
}

/**
 * The IDs of the variants in `ids` whose product no longer exists on this
 * sales channel, or `null` when Shopify couldn't tell.
 */
async function findDeadVariants(
  storefront: Storefront,
  ids: string[],
  buyerCountry: Storefront["locale"]["country"],
) {
  const dead = new Set<string>();
  for (let start = 0; start < ids.length; start += MAX_NODE_IDS) {
    const batch = ids.slice(start, start + MAX_NODE_IDS);
    const { data, errors } = await storefront.graphql(VARIANT_PRODUCTS_QUERY, {
      variables: { ids: batch, buyerCountry },
      cache: CACHE_NONE,
    });
    if (
      data?.nodes?.length !== batch.length ||
      errors?.some((error) => !isMissingProductError(error))
    ) {
      return null;
    }
    for (const [index, id] of batch.entries()) {
      if (!data.nodes[index]) dead.add(id);
    }
  }
  return dead;
}

/**
 * Removes the cart's lines whose product is gone. Returns whether the cart is
 * worth reading again. Never removes a line unless Shopify answered, for that
 * line's own variant (or a bundle's component), that it no longer exists.
 */
async function removeDeadCartLines(storefront: Storefront, cartId: string) {
  const { data, errors } = await storefront.graphql(CART_VARIANT_IDS_QUERY, {
    variables: { cartId },
    cache: CACHE_NONE,
  });
  if (errors || !data?.cart) return false;

  const lines = data.cart.lines.nodes.map(({ id, merchandise }) => ({
    id,
    variantIds: [
      merchandise.id,
      ...merchandise.components.nodes.map(
        ({ productVariant }) => productVariant.id,
      ),
    ],
  }));
  const dead = await findDeadVariants(
    storefront,
    [...new Set(lines.flatMap(({ variantIds }) => variantIds))],
    data.cart.buyerIdentity.countryCode ?? storefront.locale.country,
  );
  if (!dead) return false;
  // Another request repaired the cart after this one had failed.
  if (dead.size === 0) return true;

  const lineIds = lines
    .filter(({ variantIds }) => variantIds.some((id) => dead.has(id)))
    .map(({ id }) => id);
  const removed = await storefront.graphql(CART_LINES_REMOVE, {
    variables: { cartId, lineIds },
  });
  if (removed.errors) return false;
  // A user error here means that another request removed the lines first.
  console.warn(
    `Removed ${lineIds.length} cart line(s) whose product was deleted or unpublished: ${[...dead].join(", ")}`,
  );
  return true;
}

type GraphqlResult = {
  data?: unknown;
  errors?: readonly GraphqlError[];
  headers: Headers;
};

function getCartIdVariable(options: unknown) {
  const { id, cartId = id } =
    (options as { variables?: { id?: unknown; cartId?: unknown } } | undefined)
      ?.variables ?? {};
  return typeof cartId === "string" && cartId.startsWith("gid://shopify/Cart/")
    ? cartId
    : null;
}

/**
 * A mutation's result with `cart` in place of the one Shopify couldn't return.
 * The payload's own user errors and warnings are kept.
 */
function withCart(result: GraphqlResult, cart: unknown): GraphqlResult {
  const [key, payload] =
    Object.entries((result.data ?? {}) as Record<string, object | null>)[0] ??
    [];
  if (!(key && payload && cart)) return result;
  return {
    data: { [key]: { ...payload, cart } },
    headers: result.headers,
  };
}

/**
 * `storefront` for Hydrogen's cart handlers: a cart operation that fails on a
 * dead line removes that line and then succeeds.
 *
 * A query runs again. A mutation doesn't: Shopify already applied the change
 * and only failed to return the cart, so running it twice would add the item
 * twice. It answers with the cart from `readCart` instead.
 */
export function withCartRepair(
  storefront: Storefront,
  readCart?: (cartId: string) => Promise<unknown>,
): Storefront {
  async function graphql(document: string, options?: unknown) {
    const run = storefront.graphql as unknown as (
      document: string,
      options?: unknown,
    ) => Promise<GraphqlResult>;
    const result = await run(document, options);
    const cartId = getCartIdVariable(options);
    if (!(cartId && result.errors?.some(isNullFieldError))) return result;
    try {
      if (!(await removeDeadCartLines(storefront, cartId))) return result;
      if (/\bmutation\s+\w+/.test(document)) {
        return withCart(result, await readCart?.(cartId));
      }
      return await run(document, options);
    } catch (error) {
      console.error("Failed to repair the cart", error);
      return result;
    }
  }
  return { ...storefront, graphql } as unknown as Storefront;
}
