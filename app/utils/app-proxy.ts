import { APP_PROXY_PREFIXES } from "~/utils/app-proxy-config";
import { delocalizePath } from "~/utils/locale";

/**
 * Whether the server forwards `path` to an installed Shopify app. The router
 * has no route for such a path, so links to it must load the document.
 */
export function isAppProxyPath(path: string): boolean {
  const [, firstSegment] = delocalizePath(path).split(/[/?#]/);
  return APP_PROXY_PREFIXES.some((prefix) => prefix === firstSegment);
}
