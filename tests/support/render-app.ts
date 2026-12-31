import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { TranslationProvider } from "@weaverse/hydrogen/react-router";
import { build, type Plugin } from "esbuild";
import {
  type ComponentType,
  createElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  createStaticHandler,
  createStaticRouter,
  StaticRouterProvider,
} from "react-router";
import englishContent from "../../app/i18n/en.json" with { type: "json" };

const APP_DIR = new URL("../../app/", import.meta.url);
const CACHE_DIR = new URL(
  "../../node_modules/.cache/pilot-tests/",
  import.meta.url,
);

/**
 * Compiles an app component and returns its module.
 *
 * Playwright owns the JSX runtime for files under `testDir`, and its elements
 * are not React nodes — importing an app `.tsx` directly yields objects React
 * refuses to render. Compiling with esbuild (already installed; the bundler
 * `@shopify/cli` ships) produces real `react/jsx-runtime` calls, so the
 * component under test is the one that ships.
 */
export async function loadComponent<T = Record<string, ComponentType<never>>>(
  entry: string,
  stubs?: Record<string, string>,
): Promise<T> {
  return loadAppModule<T>(entry, stubs);
}

/**
 * Resolves imports that exist in the dependency graph but not on disk.
 *
 * Several media elements declare optional peers that were never installed.
 * The app never reaches any of them on the paths under test — they are pulled
 * in by side-effect imports — but esbuild fails the whole bundle on an
 * unresolved specifier. The stub throws if one is ever actually called, so a
 * real dependency on them cannot hide behind this.
 */
const stubUnresolvable: Plugin = {
  name: "stub-unresolvable",
  setup(build) {
    const missing = /^(custom-media-element|super-media-element)(\/|$)/;
    build.onResolve({ filter: missing }, (args) => ({
      path: args.path,
      namespace: "stub-unresolvable",
    }));
    // CommonJS: esbuild then satisfies any named import without the stub
    // having to enumerate exports it cannot know.
    build.onLoad({ filter: /.*/, namespace: "stub-unresolvable" }, (args) => ({
      contents: `module.exports = new Proxy(function () {}, {
        get: () => {
          throw new Error(${JSON.stringify(`${args.path} is stubbed in tests but was used`)});
        },
      });`,
      loader: "js",
    }));
  },
};

/**
 * Replaces whole modules, keyed by import specifier, with the given source.
 *
 * For third-party boundaries that render nothing on the server — a portal
 * that waits for a mount, a widget that waits for the viewport — so the app
 * code around them can still be observed. Only the named specifiers change;
 * everything else is bundled as it ships.
 */
function stubModules(stubs: Record<string, string>): Plugin {
  return {
    name: "stub-modules",
    setup(build) {
      const names = Object.keys(stubs);
      if (names.length === 0) {
        return;
      }
      const escaped = names.map((n) =>
        n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      );
      build.onResolve(
        { filter: new RegExp(`^(${escaped.join("|")})$`) },
        (args) => ({
          path: args.path,
          namespace: "stub-modules",
        }),
      );
      build.onLoad({ filter: /.*/, namespace: "stub-modules" }, (args) => ({
        contents: stubs[args.path],
        loader: "jsx",
        resolveDir: new URL(".", APP_DIR).pathname,
      }));
    },
  };
}

/**
 * Compiles any app module and returns it.
 *
 * Route modules import UI chains that use extensionless deep paths — legal for
 * a bundler, unresolvable for Node's ESM loader — so the module a test imports
 * has to be bundled the way the app itself is, not resolved by hand.
 */
export async function loadAppModule<T>(
  entry: string,
  stubs: Record<string, string> = {},
): Promise<T> {
  const out = await build({
    entryPoints: [new URL(entry, APP_DIR).pathname],
    bundle: true,
    write: false,
    format: "esm",
    platform: "neutral",
    jsx: "automatic",
    target: "es2022",
    resolveExtensions: [".tsx", ".ts", ".jsx", ".js", ".mjs", ".json"],
    alias: { "~": new URL(".", APP_DIR).pathname },
    plugins: [stubUnresolvable, stubModules(stubs)],
    // Packages stay bundled: some ship extensionless deep imports (`react-use/
    // esm/useScroll`) that a bundler resolves and Node's ESM loader does not,
    // so externalising everything moves the failure to runtime. Only the
    // packages that break the bundle are excluded below.
    external: [
      "react",
      "react/jsx-runtime",
      "react-dom",
      "react-dom/server",
      "react-router",
      "@weaverse/*",
      "@shopify/*",
      "@radix-ui/*",
      "clsx",
    ],
    logLevel: "silent",
  });

  mkdirSync(CACHE_DIR, { recursive: true });
  // Node caches imports by URL, so stubs with other contents need another file.
  const variant = Object.keys(stubs).length
    ? `-stubbed-${createHash("sha256").update(JSON.stringify(stubs)).digest("hex").slice(0, 12)}`
    : "";
  const compiled = new URL(
    `${`${entry}${variant}`.replace(/[^a-z0-9]/gi, "-")}.mjs`,
    CACHE_DIR,
  );
  writeFileSync(compiled, out.outputFiles[0].contents);
  return (await import(compiled.href)) as T;
}

/**
 * Renders `children` under a real router whose root loader returns `rootData`.
 *
 * `useThemeSettings` reads `weaverseTheme` from the root route's loader data,
 * so a component can only be exercised inside a router that actually has one.
 *
 * The tree sits in the translation provider the app always has. Text comes from
 * `weaverseTheme.staticContent`, or Pilot's English when a test passes none.
 *
 * `pathname` is the URL the router renders at. It matters for anything reading
 * `useLocation` — with a `url-path` locale strategy that includes every
 * component deriving a market-aware link or API path, which cannot be
 * exercised at `/` because the default market has no prefix.
 */
export async function renderInApp(
  rootData: Record<string, unknown>,
  children: (() => ReactElement) | ReactNode,
  pathname = "/",
): Promise<string> {
  const theme = rootData.weaverseTheme as
    | {
        staticContent?: Record<string, unknown>;
        merchantOverrides?: Record<string, unknown> | null;
      }
    | undefined;
  const Subject = typeof children === "function" ? children : () => children;
  const routes = [
    {
      id: "root",
      path: "*",
      loader: () => rootData,
      Component: () =>
        createElement(TranslationProvider, {
          staticContent: theme?.staticContent ?? englishContent,
          merchantOverrides: theme?.merchantOverrides ?? null,
          children: createElement(Subject),
        }),
    },
  ];
  const handler = createStaticHandler(routes);
  const context = await handler.query(
    new Request(`http://localhost${pathname}`),
  );
  // A `Response` means the route redirected or threw; there is no tree to
  // render and a test asserting on markup would silently pass on empty output.
  if (context instanceof Response) {
    throw new Error(`root route did not render: ${context.status}`);
  }
  const router = createStaticRouter(routes, context);

  return renderToStaticMarkup(
    createElement(StaticRouterProvider, { router, context, hydrate: false }),
  );
}
