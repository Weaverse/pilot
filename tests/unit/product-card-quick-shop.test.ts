import { expect, test } from "@playwright/test";
import {
  TranslationProvider,
  TranslationStore,
} from "@weaverse/hydrogen/react-router";
import { createElement, type ReactElement } from "react";
import { loadComponent, renderInApp } from "../support/render-app";

/**
 * The quick-shop label, exercised through the real `ProductCard`.
 *
 * `QuickShopTrigger` reads its own copy with `t()`. `ProductCard` once forwarded
 * the old `pcardQuickShopButtonText` setting as a prop, which masked published
 * and live edits. Mounting the card catches that bypass; mounting only the
 * trigger would not.
 */

/**
 * A storefront with a label still saved in the old theme setting.
 *
 * The trigger only renders its label in `text` mode, and only renders at all
 * when quick shop is enabled.
 */
const OLD_SETTINGS = {
  pcardEnableQuickShop: true,
  pcardQuickShopButtonType: "text",
  pcardQuickShopButtonText: "OLD SETTING LABEL",
};

const STATIC_CONTENT = { product: { quickShop: "BUNDLED LABEL" } };

/** The minimum `ProductCardFragment` shape the card reads while rendering. */
const PRODUCT = {
  id: "gid://shopify/Product/1",
  title: "Hoodie",
  handle: "hoodie",
  publishedAt: "2020-01-01T00:00:00Z",
  availableForSale: true,
  images: { nodes: [] },
  badges: [],
  options: [],
  variants: { nodes: [] },
  priceRange: {
    minVariantPrice: { amount: "10.0", currencyCode: "USD" },
    maxVariantPrice: { amount: "10.0", currencyCode: "USD" },
  },
};

/**
 * Renders the shipped `ProductCard` for a merchant carrying `OLD_SETTINGS`.
 *
 * `published` is what the Translation Manager has stored; `live` is an
 * unpublished Studio edit. Both are passed as the SDK delivers them, so the
 * precedence under test is the one production runs.
 */
async function renderCard({
  published,
  live,
}: {
  published?: Record<string, unknown> | null;
  live?: Record<string, string>;
}): Promise<string> {
  const { ProductCard } = await loadComponent<{
    ProductCard: (props: Record<string, unknown>) => ReactElement;
  }>("components/product-card/index.tsx");

  const store = new TranslationStore();
  if (live) {
    store.setOverrides(live);
  }

  return renderInApp(
    {
      weaverseTheme: {
        theme: OLD_SETTINGS,
        staticContent: STATIC_CONTENT,
        merchantOverrides: published ?? null,
      },
    },
    () =>
      createElement(TranslationProvider, {
        staticContent: STATIC_CONTENT,
        merchantOverrides: published ?? null,
        translationStore: store,
        children: createElement(ProductCard, { product: PRODUCT }),
      }),
  );
}

/** The label the button rendered, or `null` when the button has no text. */
function quickShopLabel(html: string): string | null {
  const match = html.match(
    /quick-shop[^>]*>.*?<span class="px-2">(.*?)<\/span>/,
  );
  return match ? match[1] : null;
}

test("a published translation is the quick-shop label", async () => {
  const html = await renderCard({
    published: { product: { quickShop: "PUBLISHED" } },
  });

  expect(quickShopLabel(html)).toBe("PUBLISHED");
  expect(html).not.toContain("OLD SETTING LABEL");
});

test("a live Studio edit is the quick-shop label", async () => {
  const html = await renderCard({ live: { "product.quickShop": "LIVE" } });

  expect(quickShopLabel(html)).toBe("LIVE");
  expect(html).not.toContain("OLD SETTING LABEL");
});

test("a published translation cleared to empty renders empty", async () => {
  // Clearing is an edit: the merchant removed the label deliberately.
  const html = await renderCard({ published: { product: { quickShop: "" } } });

  expect(quickShopLabel(html)).toBe("");
  expect(html).not.toContain("OLD SETTING LABEL");
  expect(html).not.toContain("BUNDLED LABEL");
});

test("a live edit cleared to empty previews as empty", async () => {
  const html = await renderCard({ live: { "product.quickShop": "" } });

  expect(quickShopLabel(html)).toBe("");
  expect(html).not.toContain("OLD SETTING LABEL");
  expect(html).not.toContain("BUNDLED LABEL");
});

test("with nothing published the theme's copy renders, not the old setting", async () => {
  const html = await renderCard({});

  expect(quickShopLabel(html)).toBe("BUNDLED LABEL");
  expect(html).not.toContain("OLD SETTING LABEL");
});
