import { expect, test } from "@playwright/test";
import { serverFetch } from "../support/hydrogen-env";

/**
 * A cart line whose product was deleted or unpublished fails every cart query
 * (Weaverse/pilot#166). These run through the real worker against a fake
 * Storefront API that fails the way Shopify does.
 */

const CART_ID = "gid://shopify/Cart/c1";
const NULL_PRODUCT = {
  message: "Cannot return null for non-nullable field ProductVariant.product",
};

type Line = { id: string; variant: string; components?: string[] };

function createShop({
  lines,
  dead,
  failLookup = false,
  lookupError = NULL_PRODUCT,
  repairedMeanwhile = false,
}: {
  lines: Line[];
  dead: string[];
  failLookup?: boolean;
  lookupError?: { message: string };
  /** Another request removes the dead lines right after the first failure. */
  repairedMeanwhile?: boolean;
}) {
  let cartLines = [...lines];
  const operations: string[] = [];
  const readCartIds: unknown[] = [];
  const lookupCountries: unknown[] = [];

  function isDead({ variant, components = [] }: Line) {
    return [variant, ...components].some((id) => dead.includes(id));
  }
  function fullCart() {
    return {
      id: CART_ID,
      checkoutUrl: "https://checkout.test/cart/c/c1",
      totalQuantity: cartLines.length,
      discountCodes: [],
      lines: { nodes: cartLines.map(({ id }) => ({ id })) },
    };
  }
  /** A selection of the whole cart, `null` while it holds a dead line. */
  function readCart(wrap: (cart: unknown) => unknown) {
    return cartLines.some(isDead)
      ? { data: wrap(null), errors: [NULL_PRODUCT] }
      : { data: wrap(fullCart()) };
  }

  function answer(operation: string, variables: Record<string, unknown>) {
    switch (operation) {
      case "Cart":
        readCartIds.push(variables.id ?? variables.cartId);
        return readCart((cart) => ({ cart }));
      case "CartLinesAdd": {
        for (const line of variables.lines as { merchandiseId: string }[]) {
          cartLines.push({
            id: `line-${cartLines.length + 1}`,
            variant: line.merchandiseId,
          });
        }
        return readCart((cart) => ({
          cartLinesAdd: { cart, userErrors: [], warnings: [] },
        }));
      }
      case "PilotCartBuyerIdentity":
        return {
          data: { cartBuyerIdentityUpdate: { cart: {}, userErrors: [] } },
        };
      case "PilotCartVariantIds":
        if (repairedMeanwhile) {
          cartLines = cartLines.filter((line) => !isDead(line));
        }
        return {
          data: {
            cart: {
              buyerIdentity: { countryCode: "DE" },
              lines: {
                nodes: cartLines.map(({ id, variant, components = [] }) => ({
                  id,
                  merchandise: {
                    id: variant,
                    components: {
                      nodes: components.map((component) => ({
                        productVariant: { id: component },
                      })),
                    },
                  },
                })),
              },
            },
          },
        };
      case "PilotVariantProducts":
        lookupCountries.push(variables.buyerCountry);
        return failLookup
          ? { data: null, errors: [{ message: "Throttled" }] }
          : {
              data: {
                nodes: (variables.ids as string[]).map((id) =>
                  dead.includes(id) ? null : { id, product: { id: "p" } },
                ),
              },
              // Shopify nulls the node and reports the field that failed it.
              ...((variables.ids as string[]).some((id) =>
                dead.includes(id),
              ) && {
                errors: [lookupError],
              }),
            };
      case "PilotCartDeadLinesRemove":
        cartLines = cartLines.filter(
          ({ id }) => !(variables.lineIds as string[]).includes(id),
        );
        return { data: { cartLinesRemove: { userErrors: [] } } };
      default:
        throw new Error(`Unexpected operation ${operation}`);
    }
  }

  async function send(request: Request) {
    const realFetch = globalThis.fetch;
    const { error, warn } = console;
    // The failures here are deliberate.
    console.error = () => {};
    console.warn = () => {};
    globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
      const body = typeof init?.body === "string" ? init.body : "";
      if (!body.includes('"query"')) return Response.json({});
      const { query, variables = {} } = JSON.parse(body) as {
        query: string;
        variables?: Record<string, unknown>;
      };
      const operation = /(?:query|mutation)\s+(\w+)/.exec(query)?.[1] ?? "";
      operations.push(operation);
      return Response.json(answer(operation, variables));
    }) as typeof globalThis.fetch;
    try {
      return await serverFetch(request);
    } finally {
      globalThis.fetch = realFetch;
      Object.assign(console, { error, warn });
    }
  }

  return {
    send,
    operations,
    readCartIds,
    lookupCountries,
    lineIds: () => cartLines.map(({ id }) => id),
  };
}

const HEADERS = { Cookie: "cart=c1", Origin: "https://shop.test" };

function readCart() {
  return new Request("https://shop.test/api/cart", { headers: HEADERS });
}

function addToCart(merchandiseId: string, cartId?: string) {
  return new Request("https://shop.test/api/cart", {
    method: "POST",
    headers: { ...HEADERS, "Content-Type": "application/json" },
    body: JSON.stringify({
      intent: "add",
      cartId,
      lines: [{ merchandiseId, quantity: 1 }],
    }),
  });
}

async function readBody(response: Response) {
  return (await response.json()) as {
    cart: { lines: { nodes: unknown[] } };
    errors?: unknown;
  };
}

const LIVE = { id: "live", variant: "gid://shopify/ProductVariant/1" };
const DEAD = { id: "dead", variant: "gid://shopify/ProductVariant/2" };

test("reading the cart drops the deleted product and keeps the rest", async () => {
  const shop = createShop({ lines: [LIVE, DEAD], dead: [DEAD.variant] });

  const response = await shop.send(readCart());

  expect(response.status).toBe(200);
  const { cart, errors } = await readBody(response);
  expect(errors).toBeUndefined();
  expect(cart.lines.nodes).toEqual([{ id: "live" }]);
  expect(shop.lineIds()).toEqual(["live"]);
});

test("a bundle with a deleted component is dropped too", async () => {
  const bundle = { ...DEAD, variant: "bundle", components: [DEAD.variant] };
  const shop = createShop({ lines: [LIVE, bundle], dead: [DEAD.variant] });

  await shop.send(readCart());

  expect(shop.lineIds()).toEqual(["live"]);
});

test("adding to a broken cart adds the item once and returns the cart", async () => {
  const shop = createShop({ lines: [LIVE, DEAD], dead: [DEAD.variant] });

  const response = await shop.send(addToCart("gid://shopify/ProductVariant/3"));

  expect(response.status).toBe(200);
  const { cart } = await readBody(response);
  expect(cart.lines.nodes).toEqual([{ id: "live" }, { id: "line-3" }]);
  expect(shop.operations.filter((name) => name === "CartLinesAdd")).toEqual([
    "CartLinesAdd",
  ]);
});

test("no line is removed when Shopify can't tell which product is gone", async () => {
  const shop = createShop({
    lines: [LIVE, DEAD],
    dead: [DEAD.variant],
    failLookup: true,
  });

  await shop.send(readCart());

  expect(shop.lineIds()).toEqual(["live", "dead"]);
  expect(shop.operations).not.toContain("PilotCartDeadLinesRemove");
});

test("a healthy cart is read once", async () => {
  const shop = createShop({ lines: [LIVE], dead: [] });

  await shop.send(readCart());

  expect(shop.operations).toEqual(["Cart"]);
});

test("an error about anything but the product removes nothing", async () => {
  const shop = createShop({
    lines: [LIVE, DEAD],
    dead: [DEAD.variant],
    lookupError: {
      message: "Cannot return null for non-nullable field Product.id",
    },
  });

  await shop.send(readCart());

  expect(shop.lineIds()).toEqual(["live", "dead"]);
});

test("a cart that another request just repaired is read again", async () => {
  const shop = createShop({
    lines: [LIVE, DEAD],
    dead: [DEAD.variant],
    repairedMeanwhile: true,
  });

  const read = await readBody(await shop.send(readCart()));

  expect(read.errors).toBeUndefined();
  expect(read.cart.lines.nodes).toEqual([{ id: "live" }]);
  expect(shop.operations).not.toContain("PilotCartDeadLinesRemove");
});

test("adding while another request repairs the cart adds the item once", async () => {
  const shop = createShop({
    lines: [LIVE, DEAD],
    dead: [DEAD.variant],
    repairedMeanwhile: true,
  });

  const response = await shop.send(addToCart("gid://shopify/ProductVariant/3"));

  expect(response.status).toBe(200);
  expect(shop.lineIds()).toEqual(["live", "line-3"]);
});

test("a change that names its cart gets that cart back, not the cookie's", async () => {
  const shop = createShop({ lines: [LIVE, DEAD], dead: [DEAD.variant] });

  await shop.send(
    addToCart("gid://shopify/ProductVariant/3", "gid://shopify/Cart/other"),
  );

  expect(shop.readCartIds).toEqual(["gid://shopify/Cart/other"]);
});

test("products are looked up in the cart's country, not the page's", async () => {
  const shop = createShop({ lines: [LIVE, DEAD], dead: [DEAD.variant] });

  await shop.send(readCart());

  expect(shop.lookupCountries).toEqual(["DE"]);
});
