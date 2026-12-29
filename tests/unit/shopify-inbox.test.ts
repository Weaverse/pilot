import { expect, test } from "@playwright/test";
import { apiRequestsFrom, closeSharedBrowser } from "../support/browser-render";

test.afterAll(closeSharedBrowser);

/** Clicks through the chat in a real browser and returns what it reported. */
async function reports(click: string[], { enabled = true } = {}) {
  const requests = await apiRequestsFrom({
    entry: "../tests/support/shopify-inbox-probe.tsx",
    exportName: "ChatProbe",
    props: { enabled },
    pathname: "/",
    wrapInTranslationProvider: false,
    click,
  });
  return requests
    .map((url) => new URL(url, "https://shop.test"))
    .filter((url) => url.pathname === "/api/report")
    .map((url) => Object.fromEntries(url.searchParams));
}

test("a click before Shopify's code has loaded opens the chat once it has", async () => {
  expect(await reports([".shopify-inbox-launcher", "#load"])).toEqual([
    { event: "show" },
  ]);
});

test("an open chat isn't opened again", async () => {
  expect(
    (await reports(["#load", ".shopify-inbox-launcher", "#message-us"])).filter(
      ({ event }) => event === "show",
    ),
  ).toHaveLength(1);
});

test("turning the chat on in Studio's preview loads Shopify's code", async () => {
  const requests = await apiRequestsFrom({
    entry: "../tests/support/shopify-inbox-probe.tsx",
    exportName: "LiveToggleProbe",
    props: {},
    pathname: "/",
    wrapInTranslationProvider: false,
    click: "#enable",
    modules: {
      "https://cdn.shopify.com/storefront/web-components/agent.js": `fetch("/api/report?event=loaded");`,
    },
  });
  expect(requests.filter((url) => url.includes("event=loaded"))).toHaveLength(
    1,
  );
});

test("a button does nothing while the chat is off", async () => {
  expect(await reports(["#message-us"], { enabled: false })).toEqual([
    { event: "click", opened: "false" },
  ]);
});

test("the chat stays hidden until every overlay has closed", async () => {
  expect(await reports(["#overlays"])).toEqual([
    { event: "overlays", both: "true", one: "true", none: "false" },
  ]);
});
