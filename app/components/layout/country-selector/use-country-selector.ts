import { buildProductSelectionSearchParams } from "@shopify/hydrogen";
import { useLocation, useRouteLoaderData } from "react-router";
import type { RootLoader } from "~/root";
import type { loader as productLoader } from "~/routes/products/product";
import {
  DEFAULT_LOCALE,
  delocalizePath,
  type Locale,
  localizePath,
  resolveLocale,
  SUPPORTED_LOCALES,
} from "~/utils/locale";

export type CountryGroup = {
  country: string;
  label: string;
  locales: Locale[];
};

/**
 * Markets grouped by country, English last within a country so a market's own
 * language leads the list.
 */
const COUNTRY_GROUPS: CountryGroup[] = (() => {
  const groups: CountryGroup[] = [];
  for (const locale of SUPPORTED_LOCALES) {
    const group = groups.find((item) => item.country === locale.country);
    if (group) {
      group.locales.push(locale);
    } else {
      groups.push({
        country: locale.country,
        label: locale.label,
        locales: [locale],
      });
    }
  }
  for (const group of groups) {
    group.locales.sort(
      (a, b) => Number(a.language === "EN") - Number(b.language === "EN"),
    );
  }
  return groups;
})();

export function useCountrySelector() {
  const rootData = useRouteLoaderData<RootLoader>("root");
  const productData = useRouteLoaderData<typeof productLoader>(
    "routes/products/product",
  );
  const { pathname, search, state } = useLocation();
  const selectedLocale =
    rootData?.selectedLocale ?? resolveLocale(pathname) ?? DEFAULT_LOCALE;

  // Option names and values are translated, so another language doesn't know
  // the ones in the URL and would open the wrong variant. Hydrogen turns
  // `?variant=<id>` into the new language's options. The product page keeps a
  // variant selected without a loader run in the location state.
  let query = search;
  if (productData) {
    const { product } = productData;
    const variantId: string | undefined =
      state?.variantId ?? product.selectedOrFirstAvailableVariant?.id;
    const params = buildProductSelectionSearchParams({
      style: "variant",
      variant: variantId ? { id: variantId } : undefined,
      selectedOptions: [],
      optionNames: product.options.map((option) => option.name),
      base: new URLSearchParams(search),
    });
    query = params.size ? `?${params}` : "";
  }

  return {
    selectedLocale,
    groupedCountries: COUNTRY_GROUPS,
    /**
     * The same page in another market. Query is preserved so an active filter
     * or search survives the switch; a selected variant goes by ID.
     */
    getRedirectUrl(locale: Locale) {
      return localizePath(delocalizePath(pathname) + query, locale);
    },
  };
}
