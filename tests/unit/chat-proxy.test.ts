import { expect, test } from "@playwright/test";
import { serverFetch } from "../support/hydrogen-env";

/** Sends `path` through `server.ts` and returns what reached the store. */
async function forwarded(path: string, init?: RequestInit) {
  const urls: string[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    urls.push(String(input instanceof Request ? input.url : input));
    return new Response("ok");
  }) as typeof globalThis.fetch;
  try {
    await serverFetch(new Request(`https://pilot.test${path}`, init));
    return urls.map((url) => new URL(url).pathname);
  } finally {
    globalThis.fetch = realFetch;
  }
}

test("the chat's requests reach the store without the page's market", async () => {
  expect(
    await forwarded("/__shopify/de-de/agent/buyer-claims?desktop=1"),
  ).toEqual(["/agent/buyer-claims"]);
  expect(await forwarded("/__shopify/zh-cn/cart.json")).toEqual(["/cart.json"]);
  expect(await forwarded("/__shopify/agent/buyer-claims")).toEqual([
    "/agent/buyer-claims",
  ]);
});

test("other proxied requests keep their market", async () => {
  expect(await forwarded("/__shopify/de-de/search/suggest.json")).toEqual([
    "/de-de/search/suggest.json",
  ]);
  // Not a market of this storefront.
  expect(await forwarded("/__shopify/en-xx/agent/buyer-claims")).toEqual([
    "/en-xx/agent/buyer-claims",
  ]);
});
