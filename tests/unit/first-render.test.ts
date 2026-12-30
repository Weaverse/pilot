import { expect, test } from "@playwright/test";
import { createElement, type ReactElement } from "react";
import { loadComponent, renderInApp } from "../support/render-app";

type Component = (props: Record<string, unknown>) => ReactElement;

const ROOT_DATA = {
  weaverseTheme: {
    theme: { revealElementsOnScroll: true, pcardShowImageOnHover: true },
    staticContent: {},
    merchantOverrides: null,
  },
};
const IMAGE = {
  url: "https://cdn.shopify.com/a.jpg",
  width: 800,
  height: 1000,
};

/**
 * The server's HTML is all a visitor on a slow connection has until the
 * scripts run, so nothing in it may wait for hydration to become visible.
 */
test("the server renders images without the loading blur", async () => {
  const { Image } = await loadComponent<{ Image: Component }>(
    "components/image.tsx",
  );
  const html = await renderInApp(ROOT_DATA, () =>
    createElement(Image, { data: IMAGE, width: 800 }),
  );

  expect(html).toContain("a.jpg");
  expect(html).not.toContain("blur-xl");
  expect(html).not.toContain("animate-pulse");
});

test("the server renders sections and headings visible when scroll reveals are on", async () => {
  const { Section } = await loadComponent<{ Section: Component }>(
    "components/section.tsx",
  );
  const { ScrollReveal } = await loadComponent<{ ScrollReveal: Component }>(
    "components/scroll-reveal.tsx",
  );
  const html = await renderInApp(ROOT_DATA, () =>
    createElement(Section, {}, createElement(ScrollReveal, {}, "Sale")),
  );

  expect(html).toContain("Sale");
  expect(html).not.toContain("data-reveal");
});
