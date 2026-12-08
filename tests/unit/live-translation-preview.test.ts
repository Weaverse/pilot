import { expect, test } from "@playwright/test";
import {
  TranslationProvider,
  TranslationStore,
} from "@weaverse/hydrogen/react-router";
import { createElement, type ReactElement } from "react";
import { loadComponent, renderInApp } from "../support/render-app";

/**
 * Live design-mode edits must be visible in Studio before they are published.
 *
 * The SDK resolves a key as `designOverrides ?? merchantOverrides ??
 * staticContent`, so a live edit outranks everything persisted. A component
 * that reads its copy from anywhere but `t()` would not update in the preview.
 *
 * These render the shipped components rather than re-implementing the
 * precedence rule. The theme settings still carry values saved under the old
 * setting names, which must never render.
 */

/** A storefront with both strings still saved in the old theme settings. */
const OLD_SETTINGS = {
  topbarText: "<p>OLD SETTING ANNOUNCEMENT</p>",
  pcardQuickShopButtonText: "OLD SETTING LABEL",
  // The quick-shop trigger only renders its label in `text` mode.
  pcardQuickShopButtonType: "text",
  pcardEnableQuickShop: true,
};

const STATIC_CONTENT = {
  announcement: { topbarText: "<p>BUNDLED ANNOUNCEMENT</p>" },
  product: { quickShop: "BUNDLED LABEL" },
};

const ROOT_DATA = {
  weaverseTheme: {
    theme: OLD_SETTINGS,
    staticContent: STATIC_CONTENT,
    merchantOverrides: null,
  },
};

/**
 * The shipped provider carrying `overrides` as unpublished design-mode edits.
 *
 * `children` goes in props because `TranslationProviderProps` requires it.
 */
function withLiveEdits(
  overrides: Record<string, string>,
  children: ReactElement,
  staticContent: Record<string, unknown> = STATIC_CONTENT,
) {
  const store = new TranslationStore();
  store.setOverrides(overrides);

  return createElement(TranslationProvider, {
    staticContent,
    translationStore: store,
    children,
  });
}

test("a live announcement edit is previewed", async () => {
  const { ScrollingAnnouncement } = await loadComponent<{
    ScrollingAnnouncement: () => ReactElement;
  }>("components/layout/scrolling-announcement.tsx");

  const html = await renderInApp(ROOT_DATA, () =>
    withLiveEdits(
      { "announcement.topbarText": "<p>LIVE STUDIO EDIT</p>" },
      createElement(ScrollingAnnouncement),
    ),
  );

  expect(html).toContain("LIVE STUDIO EDIT");
  expect(html).not.toContain("OLD SETTING ANNOUNCEMENT");
});

test("a live quick-shop edit is previewed", async () => {
  const { QuickShopTrigger } = await loadComponent<{
    QuickShopTrigger: (props: Record<string, unknown>) => ReactElement;
  }>("components/product-card/quick-shop.tsx");

  const html = await renderInApp(ROOT_DATA, () =>
    withLiveEdits(
      { "product.quickShop": "LIVE STUDIO EDIT" },
      createElement(QuickShopTrigger, {
        productHandle: "hoodie",
        buttonType: "text",
      }),
    ),
  );

  expect(html).toContain("LIVE STUDIO EDIT");
  expect(html).not.toContain("OLD SETTING LABEL");
});

test("without a live edit the theme's copy renders, not the old setting", async () => {
  const { QuickShopTrigger } = await loadComponent<{
    QuickShopTrigger: (props: Record<string, unknown>) => ReactElement;
  }>("components/product-card/quick-shop.tsx");

  const html = await renderInApp(ROOT_DATA, () =>
    withLiveEdits(
      {},
      createElement(QuickShopTrigger, {
        productHandle: "hoodie",
        buttonType: "text",
      }),
    ),
  );

  expect(html).toContain("BUNDLED LABEL");
  expect(html).not.toContain("OLD SETTING LABEL");
});

test("clearing a string in Studio previews as cleared", async () => {
  // Deleting the text is an edit like any other: the merchant is looking at
  // the preview to decide whether the bar should go.
  const { ScrollingAnnouncement } = await loadComponent<{
    ScrollingAnnouncement: () => ReactElement;
  }>("components/layout/scrolling-announcement.tsx");

  const html = await renderInApp(ROOT_DATA, () =>
    withLiveEdits(
      { "announcement.topbarText": "" },
      createElement(ScrollingAnnouncement),
    ),
  );

  expect(html).not.toContain("BUNDLED ANNOUNCEMENT");
  expect(html).not.toContain("OLD SETTING ANNOUNCEMENT");
});

test("a badge renders the market's copy, never a hardcoded literal", async () => {
  // Badges are the surface where a hardcoded string is least visible: the
  // English word often looks plausible in a localized page, so a regression
  // here ships quietly. Rendering the real component is the only way to catch
  // a component that stopped consulting the reader at all.
  const { NewBadge } = await loadComponent<{
    NewBadge: (props: Record<string, unknown>) => ReactElement;
  }>("components/product/badges.tsx");

  const html = await renderInApp(
    {
      weaverseTheme: {
        theme: {},
        staticContent: { badge: { new: "NEU" } },
        merchantOverrides: null,
      },
    },
    () =>
      withLiveEdits(
        {},
        createElement(NewBadge, {
          publishedAt: new Date().toISOString(),
          badgeStyle: "default",
          newBadgeColor: "#000",
          newBadgeDaysOld: 30,
        }),
        { badge: { new: "NEU" } },
      ),
  );

  expect(html).toContain("NEU");
  expect(html).not.toContain(">New<");
});
