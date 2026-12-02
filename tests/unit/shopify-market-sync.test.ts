import { runInNewContext } from "node:vm";
import { expect, test } from "@playwright/test";
import { getShopifyScriptTags } from "@shopify/hydrogen";
import {
  DEFAULT_LOCALE,
  type Locale,
  SUPPORTED_LOCALES,
} from "../../app/utils/locale";
import { syncShopifyMarket } from "../../app/utils/shopify";

const SHOP = {
  shopId: "gid://shopify/Shop/1",
  storefrontId: "1",
  myshopifyDomain: "shop.myshopify.com",
};

/** Runs Hydrogen's `window.Shopify` bootstrap script for `locale`. */
function loadPage(locale: Locale) {
  const { scripts } = getShopifyScriptTags({
    shop: SHOP,
    i18n: {
      country: locale.country,
      language: locale.language,
      currency: locale.currency,
      pathPrefix: locale.pathPrefix,
    },
  });
  const bootstrap = scripts.find(
    (script) => script.attributes.id === "shopify-global-bootstrap",
  );
  const config = String(bootstrap?.attributes["data-config"]);
  class HTMLScriptElement {
    dataset = { config };
  }
  const window: { Shopify?: unknown } & Record<string, unknown> = {
    location: { origin: "https://shop.test", host: "shop.test" },
  };
  runInNewContext(String(bootstrap?.innerHTML), {
    window,
    HTMLScriptElement,
    document: { currentScript: new HTMLScriptElement() },
  });
  return window;
}

function plain(value: unknown) {
  return JSON.parse(JSON.stringify(value));
}

test("a client-side market switch leaves window.Shopify as a page load would", () => {
  // Pilot switches markets without a page load, while `<ShopifyScripts>`
  // writes the market into `window.Shopify` only once. If a Hydrogen upgrade
  // adds a market-bound field, `syncShopifyMarket` must mirror it too.
  const targets = SUPPORTED_LOCALES.filter(
    (locale) =>
      locale.pathPrefix !== DEFAULT_LOCALE.pathPrefix &&
      locale.currency !== DEFAULT_LOCALE.currency,
  );
  expect(targets.length).toBeGreaterThan(0);

  for (const target of [...targets, DEFAULT_LOCALE]) {
    const from = target === DEFAULT_LOCALE ? targets[0] : DEFAULT_LOCALE;
    const window = loadPage(from);
    Object.assign(globalThis, { window });
    try {
      syncShopifyMarket(target);
    } finally {
      Reflect.deleteProperty(globalThis, "window");
    }
    expect(plain(window.Shopify), target.pathPrefix || "/").toEqual(
      plain(loadPage(target).Shopify),
    );
  }
});
