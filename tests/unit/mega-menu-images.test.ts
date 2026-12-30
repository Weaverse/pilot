import { expect, test } from "@playwright/test";
import { createElement, type ReactElement } from "react";
import {
  buildMegaMenuImageMap,
  getMegaMenuImage,
  normalizeBreadcrumb,
  normalizeMenuUrl,
} from "../../app/utils/mega-menu-images";
import { loadComponent, renderInApp } from "../support/render-app";

test("a menu URL is the same in every market", () => {
  for (const url of [
    "/collections/dresses",
    "/collections/dresses/",
    "/Collections/Dresses",
    "/collections/dresses?sort=new#top",
    "https://example.com/collections/dresses",
    "https://example.com/en-us/collections/dresses",
    "//example.com/de-at/collections/dresses/?a=1",
    "/zh-tw/collections/dresses",
    "/de/collections/dresses",
    " https://example.com/EN-GB/collections/dresses ",
  ]) {
    expect(normalizeMenuUrl(url), url).toBe("/collections/dresses");
  }
});

test("only a whole market segment is dropped from a menu URL", () => {
  expect(normalizeMenuUrl("/collections/en-us")).toBe("/collections/en-us");
  expect(normalizeMenuUrl("/en-usa-picks")).toBe("/en-usa-picks");
  expect(normalizeMenuUrl("https://example.com/en-us")).toBe("/");
  expect(normalizeMenuUrl("https://example.com")).toBe("/");
  expect(normalizeMenuUrl("")).toBe("");
  expect(normalizeMenuUrl(null)).toBe("");
});

test("a breadcrumb ignores casing and spacing", () => {
  expect(normalizeBreadcrumb(" Women/ Summer  Dresses /")).toBe(
    "women / summer dresses",
  );
  expect(normalizeBreadcrumb(undefined)).toBe("");
});

function image(name: string) {
  return { url: `https://cdn.test/${name}.png`, altText: name };
}

const SETTINGS = {
  megaMenuImageUrl_1: "https://example.com/en-us/collections/dresses",
  megaMenuImage_1: image("by-url"),
  megaMenuImagePath_2: "Women / Dresses",
  megaMenuImage_2: image("by-path"),
  megaMenuImageUrl_3: "/collections/dresses",
  megaMenuImage_3: image("later-slot"),
  megaMenuImageUrl_4: "/collections/no-image",
  megaMenuImageUrl_5: "/collections/all",
  megaMenuImage_5: "https://cdn.test/string.png",
};

test("only slots with an image are mapped, and the first one wins", () => {
  const { byUrl, byBreadcrumb } = buildMegaMenuImageMap(SETTINGS);
  expect([...byUrl]).toEqual([
    ["/collections/dresses", image("by-url")],
    ["/collections/all", { url: "https://cdn.test/string.png" }],
  ]);
  expect([...byBreadcrumb]).toEqual([["women / dresses", image("by-path")]]);
});

test("a tile matches by URL first, then by menu titles", () => {
  const map = buildMegaMenuImageMap(SETTINGS);
  const find = (to: string, title: string, url?: string) =>
    getMegaMenuImage(map, { to, title, url }, ["Women"]);

  expect(find("/collections/dresses", "Dresses")).toEqual(image("by-url"));
  expect(find("/collections/dresses", "Kleider")).toEqual(image("by-url"));
  expect(find("/collections/other", "Dresses")).toEqual(image("by-path"));
  expect(find("/collections/other", "Other")).toBeUndefined();
  // Pilot serves the catalog at `/products`; Shopify's menu links elsewhere.
  expect(
    find("/products", "Shop all", "https://shop.test/collections/all"),
  ).toEqual({ url: "https://cdn.test/string.png" });
});

/** The HTML of the desktop menu, with the mega menu of its first item open. */
async function renderMenu(theme: object, resource: object | null) {
  // Radix only renders an open item's content, after a hover: open it here.
  const { DesktopMenu } = await loadComponent<{
    DesktopMenu: () => ReactElement;
  }>("components/layout/menu/desktop-menu.tsx", {
    "@radix-ui/react-navigation-menu": `
      const Part = ({ children }) => <div>{children}</div>;
      const Nothing = () => null;
      const Link = ({ children }) => children;
      export { Part as Root, Part as List, Part as Item, Part as Content, Part as Trigger, Link, Nothing as Viewport };
    `,
  });
  const tile = {
    id: "tile",
    title: "Kleider",
    to: "/collections/dresses",
    items: [],
    resource,
  };
  const headerMenu = {
    items: [{ id: "women", title: "Damen", to: "/women", items: [tile] }],
  };
  return renderInApp(
    { layout: { headerMenu }, weaverseTheme: { theme } },
    () => createElement(DesktopMenu),
    "/de-de",
  );
}

test("the image from the theme settings shows in another market's menu", async () => {
  const html = await renderMenu(SETTINGS, { image: image("collection") });
  expect(html).toContain("by-url.png");
  expect(html).not.toContain("collection.png");
});

test("a configured image turns a plain dropdown into a mega menu", async () => {
  expect(await renderMenu(SETTINGS, null)).toContain("by-url.png");
});

test("without a configured image the collection's own image shows", async () => {
  expect(await renderMenu({}, { image: image("collection") })).toContain(
    "collection.png",
  );
});
