import { expect, test } from "@playwright/test";
import { createElement } from "react";
import type { LinkProps } from "../../app/components/link";
import { serverFetch } from "../support/hydrogen-env";
import { loadAppModule, renderInApp } from "../support/render-app";

/** `app-proxy-config.ts` as a theme that uses two apps would edit it. */
const ENABLED = {
  "~/utils/app-proxy-config": `
    export const APP_PROXY_PREFIXES = ["apps", "a"];
    export const APP_PROXY_STORE_FOLDERS = { "/zh-cn": "/zh-cn", "/fr-fr": "" };
  `,
};

/** The config with the feature off, whatever this theme has enabled. */
const DISABLED = {
  "~/utils/app-proxy-config": `
    export const APP_PROXY_PREFIXES = [];
    export const APP_PROXY_STORE_FOLDERS = {};
  `,
};

/** Sends `path` through `server.ts`; the store answers with `upstream`. */
async function proxy(
  path: string,
  {
    upstream = new Response("ok"),
    stubs = ENABLED,
    init,
  }: {
    upstream?: Response;
    stubs?: Record<string, string>;
    init?: RequestInit;
  } = {},
) {
  const forwarded: { url: string; method?: string }[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, options) => {
    const url = String(input instanceof Request ? input.url : input);
    forwarded.push({ url, method: options?.method });
    return upstream;
  }) as typeof globalThis.fetch;
  try {
    const response = await serverFetch(
      new Request(`https://pilot.test${path}`, init),
      stubs,
    );
    return { response, forwarded };
  } finally {
    globalThis.fetch = realFetch;
  }
}

test("an enabled prefix returns the app's response", async () => {
  const { response, forwarded } = await proxy("/a/downloads/file?x=1", {
    upstream: new Response("a,b", {
      status: 402,
      headers: {
        "content-type": "text/csv",
        "content-disposition": 'attachment; filename="a.csv"',
      },
    }),
  });

  expect(forwarded.map(({ url }) => url)).toEqual([
    "https://shop.test/a/downloads/file?x=1&_fd=0",
  ]);
  expect(response.status).toBe(402);
  expect(response.headers.get("content-type")).toBe("text/csv");
  expect(response.headers.get("content-disposition")).toContain("a.csv");
  expect(await response.text()).toBe("a,b");
});

test("an app's form post is forwarded", async () => {
  const { forwarded } = await proxy("/apps/wishlist", {
    init: { method: "POST", body: "id=1" },
  });
  expect(forwarded).toEqual([
    { url: "https://shop.test/apps/wishlist?_fd=0", method: "POST" },
  ]);
});

test("app responses are never cached for other shoppers", async () => {
  const { response } = await proxy("/apps/loyalty", {
    upstream: new Response("12 points", {
      headers: { "cache-control": "public, max-age=3600" },
    }),
  });
  const cacheControl = response.headers.get("cache-control");
  expect(cacheControl).toContain("private");
  expect(cacheControl).not.toContain("public");
});

test("a store redirect stays on the storefront, in the shopper's market", async () => {
  const redirectTo = async (path: string, location: string) => {
    const { response } = await proxy(path, {
      upstream: new Response(null, { status: 302, headers: { location } }),
    });
    return response.headers.get("location");
  };

  expect(await redirectTo("/apps/x", "https://shop.test/apps/y?_fd=0")).toBe(
    "https://pilot.test/apps/y",
  );
  expect(await redirectTo("/de-de/apps/x", "/de/apps/y")).toBe(
    "https://pilot.test/de-de/apps/y",
  );
  expect(await redirectTo("/apps/x", "https://cdn.test/file?sig=1")).toBe(
    "https://cdn.test/file?sig=1",
  );
});

test("a market-prefixed app URL reaches the store's folder for it", async () => {
  const upstreamPath = async (path: string) => {
    const { forwarded } = await proxy(path);
    return forwarded.map(({ url }) => new URL(url).pathname);
  };

  expect(await upstreamPath("/de-de/apps/x")).toEqual(["/de/apps/x"]);
  expect(await upstreamPath("/en-gb/apps/x")).toEqual(["/apps/x"]);
  expect(await upstreamPath("/zh-tw/apps/x")).toEqual(["/zh-hant/apps/x"]);
  // Mapped in `APP_PROXY_STORE_FOLDERS`.
  expect(await upstreamPath("/zh-cn/apps/x")).toEqual(["/zh-cn/apps/x"]);
  expect(await upstreamPath("/fr-fr/apps/x")).toEqual(["/apps/x"]);
});

test("a prefix that is not enabled reaches the router", async () => {
  // The test build has no routes, so reaching the router fails with a 500
  // instead of forwarding the request. The worker logs that error.
  const logError = console.error;
  console.error = () => undefined;
  try {
    await expectNotForwarded();
  } finally {
    console.error = logError;
  }
});

async function expectNotForwarded() {
  for (const [path, stubs] of [
    ["/tools/x", ENABLED],
    ["/appstore", ENABLED],
    ["/en-xx/apps/x", ENABLED],
    ["/apps/x", DISABLED],
    ["/a/x", DISABLED],
  ] as const) {
    const { response, forwarded } = await proxy(path, { stubs });
    expect(forwarded, path).toEqual([]);
    expect(response.status, path).toBe(500);
  }
}

test("links to app pages load the document", async () => {
  const isAppProxyPath = async (stubs: Record<string, string>) =>
    (
      await loadAppModule<{ isAppProxyPath: (path: string) => boolean }>(
        "utils/app-proxy.ts",
        stubs,
      )
    ).isAppProxyPath;

  const enabled = await isAppProxyPath(ENABLED);
  for (const path of ["/apps/x", "/de-de/apps/x", "/a?x=1", "/apps#top"]) {
    expect(enabled(path), path).toBe(true);
  }
  for (const path of [
    "/",
    "/appstore",
    "/tools/x",
    "/pages/apps",
    "https://other.test/apps/x",
  ]) {
    expect(enabled(path), path).toBe(false);
  }
  expect((await isAppProxyPath(DISABLED))("/apps/x")).toBe(false);
});

test("the theme's link opts app pages out of client-side navigation", async () => {
  const { Link } = await loadAppModule<{
    Link: (props: LinkProps) => React.ReactElement;
  }>("components/link.tsx", {
    ...ENABLED,
    // Shows the props the router's link receives, which leave no trace in HTML.
    "react-router": `
      import { createElement } from "react";
      export const useLocation = () => ({ pathname: "/de-de" });
      export const Link = ({ to, reloadDocument, prefetch }) =>
        createElement("a", {
          href: to.pathname ?? to,
          "data-reload": String(Boolean(reloadDocument)),
          "data-prefetch": prefetch,
        });
    `,
    "@weaverse/hydrogen/react-router": `
      export const createSchema = (schema) => schema;
      export const useThemeSettings = () => ({});
    `,
  });
  const render = (to: LinkProps["to"]) =>
    renderInApp(
      {},
      createElement(Link, { to, prefetch: "intent", animate: false }, "Open"),
    );

  expect(await render("/apps/x")).toBe(
    '<a href="/de-de/apps/x" data-reload="true" data-prefetch="none"></a>',
  );
  expect(await render({ pathname: "/apps/x", search: "?id=1" })).toBe(
    '<a href="/apps/x" data-reload="true" data-prefetch="none"></a>',
  );
  expect(await render("/products")).toBe(
    '<a href="/de-de/products" data-reload="false" data-prefetch="intent"></a>',
  );
});
