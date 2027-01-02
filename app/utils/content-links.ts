import { isAppProxyPath } from "~/utils/app-proxy";
import { delocalizePath, localizePath, resolveLocale } from "~/utils/locale";
import type { Locale } from "~/utils/locale";

/** One attribute other than `href`, whose value may contain `>` or quotes. */
const OTHER_ATTRIBUTE =
  /\s+(?!href[\s=])[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?/;

/** Up to the value of an `<a>`'s `href`, when it is a path (`/x`, not `//x`). */
const ROOT_RELATIVE_LINK = new RegExp(
  `(<a(?:${OTHER_ATTRIBUTE.source})*\\s+href\\s*=\\s*)` +
    `(?:"(/(?!/)[^"]*)"|'(/(?!/)[^']*)'|(/(?!/)[^\\s"'>]*))`,
  "gi",
);

/** A path that opens with a market, sold in or not: `/fr-ca/products/x`. */
const MARKET_PREFIXED = /^\/[a-z]{2}-[a-z]{2}(?=[/?#]|$)/i;

/** Paths the server answers only without a market prefix. */
const NEVER_PREFIXED =
  /^\/(?:account\/(?:login|authorize|refresh|logout)|admin|api|buy|cdn|checkouts?|__shopify|\.well-known)(?=[/?#]|$)/i;

/** A cart permalink that Shop Pay checks out: `/cart/<variant>:<qty>?payment`. */
const SHOP_PAY_PERMALINK = /^\/cart\/[^?#]*\?(?:[^#]*[&;])?payment(?=[=&#]|$)/i;

/** A file, such as `/size-guide.pdf`. Handles never contain a dot. */
const FILE = /^[^?#]*\.[a-z0-9]+(?=[?#]|$)/i;

/**
 * Paths the router must not open: the server answers them, or redirects them
 * to Shopify or to another site.
 */
const DOCUMENT_ONLY = /^\/(?:account|discount|cart\/[^/?#]+)(?=[/?#]|$)/i;

/**
 * A product link with a variant ID. Hydrogen turns the ID into the product's
 * options on a document request only.
 */
const PRODUCT = /^\/products\//i;

/**
 * Adds the market to the links in merchant HTML that don't name one, as the
 * theme's `Link` does, so `/products/x` in an article keeps the shopper in
 * their market. Full URLs and links that name a market are left as written.
 */
export function localizeContentLinks(html: string, locale: Locale): string {
  if (!locale.pathPrefix) {
    return html;
  }
  return html.replace(
    ROOT_RELATIVE_LINK,
    (link, start: string, double?: string, single?: string, bare?: string) => {
      const path = double ?? single ?? bare ?? "";
      if (
        MARKET_PREFIXED.test(path) ||
        NEVER_PREFIXED.test(path) ||
        SHOP_PAY_PERMALINK.test(path) ||
        FILE.test(path)
      ) {
        return link;
      }
      // Keeps the quotes, or their absence, around the value.
      const value = link.slice(start.length);
      return start + value.replace(path, () => localizePath(path, locale));
    },
  );
}

/**
 * The path to give the router for a link in merchant HTML, or `null` when the
 * browser must follow it: another site, a file, an anchor on this page, a path
 * the server owns, or another market, whose page needs a new document.
 */
export function routerPathForLink(link: URL, current: URL): string | null {
  const samePage =
    link.pathname === current.pathname && link.search === current.search;
  const path = delocalizePath(link.pathname);

  if (
    link.origin !== current.origin ||
    (samePage && link.hash) ||
    resolveLocale(link.pathname) !== resolveLocale(current.pathname) ||
    NEVER_PREFIXED.test(path) ||
    DOCUMENT_ONLY.test(path) ||
    (PRODUCT.test(path) && link.searchParams.has("variant")) ||
    FILE.test(path) ||
    isAppProxyPath(path)
  ) {
    return null;
  }
  return link.pathname + link.search + link.hash;
}
