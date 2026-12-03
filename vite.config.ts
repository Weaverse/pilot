import { reactRouter } from "@react-router/dev/vite";
import { localHttps } from "@shopify/hydrogen/vite";
import { type OxygenPlugin, oxygen } from "@shopify/mini-oxygen/vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { defineConfig } from "vite-plus";
// Client-only heavy modules replaced with a stub in the SSR build. The
// worker bundle inlines all dynamic imports, so React.lazy alone cannot
// keep them out of the server file — react-player's media stack (hls.js,
// dashjs, media-chrome, Mux/Vimeo) is ~3MB of cold-start parse cost that
// can only ever run in a browser. See app/utils/ssr-client-only-stub.ts.
const SSR_STUBBED_MODULES = new Set(["react-player"]);
function ssrStubClientOnlyModules(): Plugin {
  return {
    name: "ssr-stub-client-only-modules",
    enforce: "pre",
    resolveId(id, _importer, options) {
      if (options?.ssr && SSR_STUBBED_MODULES.has(id)) {
        return fileURLToPath(
          new URL("./app/utils/ssr-client-only-stub.ts", import.meta.url),
        );
      }
      return null;
    },
  };
}
// Oxygen's Workers compatibility date, written to `dist/server/oxygen.json`
// for deployments. MiniOxygen 4.4 otherwise uses its bundled runtime's date
// (2026-07-30), which would move production back from Hydrogen 2026.10's date.
// The plugin has no public option for it; `registerPluginOptions` is the hook
// the Shopify CLI uses. Local dev caps the date to what the runtime supports.
const OXYGEN_COMPATIBILITY_DATE = "2026-10-01";
const oxygenPlugins = oxygen();
const oxygenMain = oxygenPlugins.find(
  (plugin): plugin is OxygenPlugin => plugin.name === "oxygen:main",
);
if (!oxygenMain?.api?.registerPluginOptions) {
  throw new Error(
    "@shopify/mini-oxygen no longer exposes registerPluginOptions; pin the Oxygen compatibility date another way.",
  );
}
oxygenMain.api.registerPluginOptions({
  compatibilityDate: OXYGEN_COMPATIBILITY_DATE,
});

export default defineConfig(() => ({
  fmt: {
    ignorePatterns: [
      ".weaverse/**",
      ".react-router/**",
      ".shopify/**",
      "app/styles/**",
      "**/*.md",
      "dist/**",
      "node_modules/**",
    ],
    printWidth: 80,
    singleQuote: false,
    sortTailwindcss: {
      functions: ["clsx", "cva", "cn"],
    },
    trailingComma: "all",
  },
  lint: {
    ignorePatterns: [
      ".weaverse/**",
      ".react-router/**",
      ".shopify/**",
      "app/styles/**",
      "dist/**",
      "node_modules/**",
    ],
    jsPlugins: ["./other/oxlint-sonarjs-plugin.js"],
    plugins: ["typescript", "unicorn", "oxc", "react", "jsx-a11y"],
    rules: {
      "jsx-a11y/img-redundant-alt": "error",
      "jsx-a11y/interactive-supports-focus": "error",
      "jsx-a11y/label-has-associated-control": "error",
      "jsx-a11y/role-supports-aria-props": "error",
      "jsx-a11y/autocomplete-valid": "off",
      "jsx-a11y/click-events-have-key-events": "off",
      "jsx-a11y/no-noninteractive-element-interactions": "off",
      "jsx-a11y/no-static-element-interactions": "off",
      "no-alert": "off",
      "no-console": "off",
      "no-eval": "error",
      "no-magic-numbers": "off",
      "no-shadow": "warn",
      "no-unsafe-optional-chaining": "error",
      "no-unused-vars": [
        "warn",
        {
          args: "after-used",
          argsIgnorePattern: "^_",
          caughtErrors: "none",
          ignoreRestSiblings: true,
          vars: "local",
          varsIgnorePattern: ".*",
        },
      ],
      "sonarjs/cognitive-complexity": ["error", 50],
      "react/button-has-type": "warn",
      "react/exhaustive-deps": "warn",
      "react/no-children-prop": "warn",
      "react/no-danger": "off",
      "react/rules-of-hooks": "error",
    },
  },
  plugins: [
    // Customer Account OAuth needs an HTTPS origin; `npm run dev:https`
    // serves https://local.tryhydrogen.dev with local certificates.
    localHttps({
      enabled: process.env.npm_lifecycle_event === "dev:https",
      port: 3456,
    }),
    ...oxygenPlugins,
    reactRouter(),
    tailwindcss(),
    ssrStubClientOnlyModules(),
  ],
  resolve: {
    tsconfigPaths: true,
  },
  build: {
    assetsInlineLimit: 0,
  },
  // React Router 8 always builds with the Vite Environment API, which resolves
  // this config once for both builds, so `isSsrBuild` can't tell them apart:
  // per-build options live under each environment.
  environments: {
    ssr: {
      build: {
        // The Oxygen Worker entry. MiniOxygen's `build.ssr` default doesn't
        // apply under the Environment API, and React Router would otherwise
        // bundle its bare server build, which workerd refuses to start.
        rollupOptions: { input: "./server.ts" },
      },
    },
    client: {
      build: {
        rollupOptions: {
          output: {
            // Client only: the Worker build inlines everything into one file.
            manualChunks(id: string) {
              // Do NOT force react-player into a manual chunk: it is
              // lazy()-imported only by the hero-video section. Co-locating it
              // with an eager dep (swiper, used by the homepage slideshow) drags
              // its media stack (hls/mux/vimeo) onto every page and defeats the
              // lazy boundary. Let Rollup split it with its dynamic import.
              if (id.includes("swiper")) return "vendor-media";
              if (id.includes("react-share")) return "vendor-social";
              if (id.includes("@radix-ui")) return "vendor-radix";
            },
          },
        },
      },
    },
  },
  server: {
    hmr: process.env.HMR !== "false",
    warmup: {
      clientFiles: [
        "./app/routes/**/*",
        "./app/sections/**/*",
        "./app/components/**/*",
      ],
    },
    allowedHosts: true,
  },
  ssr: {
    optimizeDeps: {
      // React and React Router must be pre-bundled for the workerd SSR
      // runtime, or dev fails with module-interop errors.
      include: [
        "react",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "react-dom",
        "react-dom/server",
        "react-router",
        "react-router > cookie",
        "react-router > set-cookie-parser",
        "@radix-ui/react-primitive",
        "classnames",
        "react-share",
      ],
    },
  },
}));
