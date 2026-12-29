import type { AppProxyPrefix } from "@shopify/hydrogen";

/**
 * Shopify app proxy URLs to serve from this storefront.
 *
 * Installed apps (digital downloads, reviews, wishlists, loyalty) can serve
 * pages under `/apps/*`, `/a/*`, `/community/*` and `/tools/*`. List the
 * prefixes your store's apps use, for example `["apps", "a"]`, and requests
 * under them are forwarded to the store.
 *
 * Empty by default, because an enabled prefix:
 * - runs the app's HTML and scripts on your storefront's own origin, so only
 *   enable prefixes of apps you trust;
 * - takes every path under it, and the bare `/{prefix}`, before the theme's
 *   own routes and Weaverse custom pages.
 *
 * A password-protected store answers app URLs with a redirect to `/password`,
 * so remove the store password to test an app.
 */
export const APP_PROXY_PREFIXES: readonly AppProxyPrefix[] = [];

/**
 * The Online Store folder of a market, when it isn't the market's language.
 *
 * A market-prefixed app URL is forwarded to the store's folder for that
 * language: `/de-de/apps/x` becomes `/de/apps/x`, and `/en-gb/apps/x` becomes
 * `/apps/x` on an English store. The store answers 404 when it doesn't publish
 * that folder. Map such a market here, by its `pathPrefix` in
 * `SUPPORTED_LOCALES`, to the folder the store does publish, or to `""` for the
 * store's default language:
 *
 * `{ "/zh-cn": "/zh-cn", "/de-de": "" }`
 */
export const APP_PROXY_STORE_FOLDERS: Record<string, string> = {};
