import { createAppProxyServerHandlers } from "@shopify/hydrogen";
import {
  APP_PROXY_PREFIXES,
  APP_PROXY_STORE_FOLDERS,
} from "~/utils/app-proxy-config";
import { providerLanguageFor, SUPPORTED_LOCALES } from "~/utils/locale";

/**
 * Forwards the enabled app proxy prefixes to the store (see
 * `app-proxy-config.ts`). Responses are never cached: the shopper's cookies go
 * with the request, and app pages such as downloads, wishlists and loyalty
 * balances belong to one customer.
 */
export const appProxyHandlers = createAppProxyServerHandlers({
  prefixes: APP_PROXY_PREFIXES,
  personalized: true,
  storeLocalePrefix: ({ language, country }) => {
    const market = SUPPORTED_LOCALES.find(
      (locale) =>
        locale.country === country && providerLanguageFor(locale) === language,
    );
    return market && APP_PROXY_STORE_FOLDERS[market.pathPrefix];
  },
});
