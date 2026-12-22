import { expect, test } from "@playwright/test";
import { stripShopLanguageFolder } from "../../app/utils/locale";

/**
 * For a translated request, Shopify puts its Online Store language folder in
 * the menu URLs it returns: `https://shop.example/zh#` for a footer heading,
 * `https://shop.example/zh/collections/sale` for a collection.
 */
test("the Online Store language folder is removed from menu paths", () => {
  expect(stripShopLanguageFolder("/zh", "ZH_CN")).toBe("/");
  expect(stripShopLanguageFolder("/zh/collections/sale", "ZH_CN")).toBe(
    "/collections/sale",
  );
  expect(stripShopLanguageFolder("/zh-cn/pages/about", "ZH_CN")).toBe(
    "/pages/about",
  );
  expect(stripShopLanguageFolder("/vi/blogs/news", "VI")).toBe("/blogs/news");
  expect(stripShopLanguageFolder("/de/products/vest", "DE")).toBe(
    "/products/vest",
  );
});

test("other paths are unchanged", () => {
  expect(stripShopLanguageFolder("/", "EN")).toBe("/");
  expect(stripShopLanguageFolder("/collections/sale", "ZH_CN")).toBe(
    "/collections/sale",
  );
  expect(stripShopLanguageFolder("/vi/blogs/news", "ZH_CN")).toBe(
    "/vi/blogs/news",
  );
  expect(stripShopLanguageFolder("/pages/zh", "ZH_CN")).toBe("/pages/zh");
});
