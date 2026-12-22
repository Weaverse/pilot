import { expect, test } from "@playwright/test";
import { redirectIfHandleIsLocalized } from "../../app/.server/redirect";

type Resources = Array<[requested: string, current: string]>;

function redirectFrom(path: string, ...resources: Resources) {
  try {
    redirectIfHandleIsLocalized(
      new Request(`https://shop.test${path}`),
      ...resources.map(([handle, current]) => ({
        handle,
        data: { handle: current },
      })),
    );
  } catch (response) {
    const url = new URL((response as Response).headers.get("Location") ?? "");
    return url.pathname + url.search;
  }
  return null;
}

test("only the handle's own path segment changes", () => {
  expect(
    redirectFrom("/de-de/products/product?a=1", ["product", "produkt"]),
  ).toBe("/de-de/products/produkt?a=1");
  expect(
    redirectFrom("/fr-fr/blogs/news/news", ["news", "actu"], ["news", "infos"]),
  ).toBe("/fr-fr/blogs/infos/actu");
  expect(redirectFrom("/products/vest/", ["vest", "weste"])).toBe(
    "/products/weste/",
  );
});

test("a percent-encoded handle redirects once and never to itself", () => {
  expect(redirectFrom("/products/caf%C3%A9", ["café", "coffee"])).toBe(
    "/products/coffee",
  );
  expect(redirectFrom("/products/coffee", ["coffee", "café"])).toBe(
    "/products/caf%C3%A9",
  );
  expect(redirectFrom("/products/caf%C3%A9", ["café", "café"])).toBeNull();
});
