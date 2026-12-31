import { expect, test } from "@playwright/test";
import { createElement, type ReactElement } from "react";
import { resolveThemeContent } from "../../app/.server/translations";
import staticContent from "../../app/i18n/en.json" with { type: "json" };
import { resolveLocale } from "../../app/utils/locale";
import { loadComponent, renderInApp } from "../support/render-app";

type Component = (props: Record<string, unknown>) => ReactElement;

const ROOT_DATA = {
  weaverseTheme: {
    theme: { revealElementsOnScroll: false },
    staticContent,
    merchantOverrides: null,
  },
};

/** Icons are hidden from screen readers, so the link needs its own name. */
test("footer social links are named after their network", async () => {
  const { SocialLinks } = await loadComponent<{ SocialLinks: Component }>(
    "components/layout/footer/social-links.tsx",
  );
  const html = await renderInApp(ROOT_DATA, () =>
    createElement(SocialLinks, {
      socialInstagram: "https://www.instagram.com/",
      socialX: "https://x.com/",
      socialLinkedIn: "https://www.linkedin.com/",
      socialFacebook: "https://www.facebook.com/",
    }),
  );

  for (const name of ["Instagram", "X", "LinkedIn", "Facebook"]) {
    expect(html).toMatch(new RegExp(`<a [^>]*aria-label="${name}"`));
  }
});

test("the quantity input keeps a name when its visible label is cleared", async () => {
  const { Quantity } = await loadComponent<{ Quantity: Component }>(
    "components/product/quantity.tsx",
  );
  for (const [label, name] of [
    ["Menge", "Menge"],
    ["", "Quantity"],
  ]) {
    const html = await renderInApp(ROOT_DATA, () =>
      createElement(Quantity, { value: 1, onChange: () => {}, label }),
    );

    expect(html).toMatch(new RegExp(`<input [^>]*aria-label="${name}"`));
  }
});

test("icon-only buttons are named in the visitor's language", async () => {
  const { Quantity } = await loadComponent<{ Quantity: Component }>(
    "components/product/quantity.tsx",
  );
  const german = {
    weaverseTheme: {
      ...ROOT_DATA.weaverseTheme,
      staticContent: resolveThemeContent(
        resolveLocale("/de-de"),
        staticContent,
      ),
    },
  };
  const html = await renderInApp(german, () =>
    createElement(Quantity, { value: 1, onChange: () => {} }),
  );

  for (const name of ["Menge verringern", "Menge", "Menge erhöhen"]) {
    expect(html).toContain(`aria-label="${name}"`);
  }
});
