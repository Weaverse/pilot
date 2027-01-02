import { expect, test } from "@playwright/test";
import { createElement, type ReactElement } from "react";
import {
  loadAppModule,
  loadComponent,
  renderInApp,
} from "../support/render-app";

type ContentLinks = typeof import("../../app/utils/content-links");
type LocaleModule = typeof import("../../app/utils/locale");
type Component = (props: Record<string, unknown>) => ReactElement;

const ORIGIN = "https://pilot.test";
const ROOT_DATA = { weaverseTheme: { theme: {}, merchantOverrides: null } };

const { localizeContentLinks } = await loadAppModule<ContentLinks>(
  "utils/content-links.ts",
);
const { resolveLocale } = await loadAppModule<LocaleModule>("utils/locale.ts");

function localize(html: string, page = "/fr-ca/blogs/news/a") {
  return localizeContentLinks(html, resolveLocale(page));
}

/** What the router gets for `href`, clicked on `page`. */
async function routed(
  href: string,
  page = "/fr-ca/blogs/news/a",
  stubs?: Record<string, string>,
) {
  const { routerPathForLink } = await loadAppModule<ContentLinks>(
    "utils/content-links.ts",
    stubs,
  );
  const current = new URL(page, ORIGIN);
  return routerPathForLink(new URL(href, current), current);
}

test("links that name no market get the shopper's market", () => {
  expect(localize('<a href="/products/x?variant=1#reviews">x</a>')).toBe(
    '<a href="/fr-ca/products/x?variant=1#reviews">x</a>',
  );
  expect(localize(`<a class="b" href='/'>x</a>`)).toBe(
    `<a class="b" href='/fr-ca'>x</a>`,
  );
  expect(localize('<A target="_blank"\nHREF = "/pages/faq">x</A>')).toBe(
    '<A target="_blank"\nHREF = "/fr-ca/pages/faq">x</A>',
  );
  expect(localize(`<a href="/search?q=men's">x</a>`)).toBe(
    `<a href="/fr-ca/search?q=men's">x</a>`,
  );
  expect(localize("<a href=/pages/faq>x</a>")).toBe(
    "<a href=/fr-ca/pages/faq>x</a>",
  );
  expect(localize(`<a title="a > b" rel='x"y' download href="/a">x</a>`)).toBe(
    `<a title="a > b" rel='x"y' download href="/fr-ca/a">x</a>`,
  );
  expect(localize('<a href="/discount/SALE">x</a>')).toBe(
    '<a href="/fr-ca/discount/SALE">x</a>',
  );
  expect(localize('<a href="/discount/SAVE.10">x</a>')).toBe(
    '<a href="/fr-ca/discount/SAVE.10">x</a>',
  );
  expect(localize('<a href="/cart/1:2?discount=a">x</a>')).toBe(
    '<a href="/fr-ca/cart/1:2?discount=a">x</a>',
  );
});

test("every other link is left as the merchant wrote it", () => {
  for (const href of [
    "/en-ca/products/x",
    "/en-xx/products/x",
    "https://pilot.test/products/x",
    "//cdn.shopify.com/a",
    "../../products/x",
    "#size",
    "mailto:a@b.test",
    "/account/login",
    "/checkout",
    "/api/cart",
    "/cdn/shop/files/a",
    "/buy/1:2?payment=shop_pay",
    "/size-guide.pdf",
    "/checkout ",
    "/cart/1:2?discount=a&amp;payment=shop_pay",
    "/cart/1:2?discount=a&#38;payment=shop_pay",
  ]) {
    const html = `<a href="${href}">x</a>`;
    expect(localize(html), href).toBe(html);
  }
  const other = '<img src="/a.png" data-href="/b"><abbr href="/c">x</abbr>';
  expect(localize(other)).toBe(other);
  expect(localize('<a data-href="/b" href="#c">x</a>')).toBe(
    '<a data-href="/b" href="#c">x</a>',
  );
  const quoted = `<a title=' href="/b"' href="#c">x</a>`;
  expect(localize(quoted)).toBe(quoted);
  const html = '<a href="/products/x">x</a>';
  expect(localize(html, "/products/a")).toBe(html);
});

test("the router opens the shop's own pages in the same market", async () => {
  expect(await routed("/fr-ca/products/x?Size=M#reviews")).toBe(
    "/fr-ca/products/x?Size=M#reviews",
  );
  expect(await routed("../../collections/sale")).toBe(
    "/fr-ca/collections/sale",
  );
  expect(await routed("/about-us", "/pages/faq")).toBe("/about-us");
  expect(await routed("/cart", "/")).toBe("/cart");
  expect(await routed("/", "/pages/faq")).toBe("/");
  expect(await routed(`${ORIGIN}/search?q=a`, "/")).toBe("/search?q=a");
});

test("the browser follows every link the router must not open", async () => {
  for (const [href, page] of [
    ["https://other.test/products/x", "/"],
    ["mailto:a@b.test", "/"],
    ["tel:123", "/"],
    ["#size", "/fr-ca/blogs/news/a"],
    ["/size-guide.pdf", "/"],
    ["/account", "/"],
    ["/fr-ca/account/orders", "/fr-ca"],
    ["/account/login", "/"],
    ["/checkout", "/"],
    ["/cart/checkout", "/"],
    ["/fr-ca/cart/1:2", "/fr-ca"],
    ["/fr-ca/discount/SALE", "/fr-ca"],
    ["/api/cart", "/"],
    ["/buy/1:2", "/"],
    ["/fr-ca/products/x?variant=1", "/fr-ca"],
    ["/fr-ca/collections/a/products/x?variant=1", "/fr-ca"],
    ["/fr-ca/discount/SAVE.10", "/fr-ca"],
    // Another market: a new document.
    ["/products/x", "/fr-ca"],
    ["/en-ca/products/x", "/fr-ca"],
    ["/fr-ca/products/x", "/"],
  ]) {
    expect(await routed(href, page), `${href} on ${page}`).toBeNull();
  }
  expect(
    await routed("/fr-ca/apps/reviews", "/fr-ca", {
      "~/utils/app-proxy-config":
        'export const APP_PROXY_PREFIXES = ["apps"]; export const APP_PROXY_STORE_FOLDERS = {};',
    }),
  ).toBeNull();
});

test("Prose prints the market's links in the server's HTML", async () => {
  const { Prose } = await loadComponent<{ Prose: Component }>(
    "components/prose.tsx",
  );
  const html = '<p><a href="/products/x">x</a></p>';
  const localized = '<p><a href="/fr-ca/products/x">x</a></p>';
  const render = (props: Record<string, unknown>) =>
    renderInApp(ROOT_DATA, () => createElement(Prose, props), "/fr-ca/pages/a");

  expect(await render({ html, className: "mt-4" })).toBe(
    `<div class="prose mt-4">${localized}</div>`,
  );
  expect(await render({ html, unstyled: true, reveal: true, id: "a" })).toBe(
    `<div id="a">${localized}</div>`,
  );
  expect(await render({ html: "Hi", as: "p", unstyled: true })).toBe(
    "<p>Hi</p>",
  );
  expect(await render({ html: null })).toBe('<div class="prose"></div>');
});
