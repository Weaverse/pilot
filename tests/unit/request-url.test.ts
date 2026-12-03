import { expect, test } from "@playwright/test";
import { getRequestUrl } from "../../app/utils/request-url";
import { resolveLocaleFromRequest } from "../../app/utils/locale";

function url(path: string) {
  return getRequestUrl(new Request(`https://shop.test${path}`)).toString();
}

test("client-side navigation requests resolve to their page URL", () => {
  // React Router passes loaders the raw single-fetch request
  // (`v8_passThroughRequests`). Redirects and SEO URLs built from it leaked
  // `.data` into the address bar and the canonical link.
  expect(url("/products/hat.data?_routes=routes%2Fproduct")).toBe(
    "https://shop.test/products/hat",
  );
  expect(url("/collections/all.data?sort=price-high-low&_routes=a")).toBe(
    "https://shop.test/collections/all?sort=price-high-low",
  );
  expect(url("/_root.data")).toBe("https://shop.test/");
  expect(url("/collections/_.data")).toBe("https://shop.test/collections/");
  expect(url("/search.data?index&q=hat")).toBe(
    "https://shop.test/search?q=hat",
  );
});

test("document requests are unchanged", () => {
  expect(url("/products/hat?Color=Red")).toBe(
    "https://shop.test/products/hat?Color=Red",
  );
  expect(url("/")).toBe("https://shop.test/");
});

test("a market home's data request keeps its market", () => {
  const locale = resolveLocaleFromRequest(
    new Request("https://shop.test/de-de.data"),
  );
  expect(locale.pathPrefix).toBe("/de-de");
});
