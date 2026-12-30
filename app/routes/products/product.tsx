import {
  buildProductSelectionSearchParams,
  type ValidProductSelectionResult,
} from "@shopify/hydrogen";
import { getSelectedProductOptions } from "@weaverse/hydrogen/react-router";
import { useEffect, useState } from "react";
import type { LoaderFunctionArgs, MetaArgs } from "react-router";
import { useLoaderData, useLocation, useNavigate } from "react-router";
import invariant from "tiny-invariant";
import { redirectIfHandleIsLocalized } from "~/.server/redirect";
import { selectRequestedVariant } from "~/.server/requested-variant";
import { seoPayload } from "~/.server/seo";
import {
  type ProductFormData,
  ProductProvider,
  productOptionPath,
  useSelectedVariant,
} from "~/components/product/product-form";
import { ProductView } from "~/components/root/analytics-views";
import { PRODUCT_QUERY } from "~/graphql/queries";
import { CACHE_DEFAULT, routeHeaders } from "~/utils/cache";
import { localizePath, resolveLocale } from "~/utils/locale";
import { rememberViewedProduct } from "~/utils/recently-viewed";
import { seoMetaFromMatches } from "~/utils/seo";
import { unwrapStorefront } from "~/utils/storefront";
import { WeaverseContent } from "~/weaverse";
import {
  getComplementaryProducts,
  getRecommendedProducts,
} from "./recommended-product";
import { getRequestUrl } from "~/utils/request-url";

export const headers = routeHeaders;

export async function loader({ params, request, context }: LoaderFunctionArgs) {
  const { productHandle: handle } = params;

  invariant(handle, "Missing productHandle param, check route filename");

  const { storefront, weaverse } = context;
  // Search tracking (`_pos`, `_sid`...) isn't an option: as one, it would give
  // every search its own cached copy of the product.
  const selectedOptions = getSelectedProductOptions(request).filter(
    ({ name }) => !name.startsWith("_"),
  );
  const [{ shop, product: loadedProduct }, weaverseData] = await Promise.all([
    storefront
      .graphql(PRODUCT_QUERY, {
        variables: { handle, selectedOptions },
        cache: CACHE_DEFAULT,
      })
      .then(unwrapStorefront),
    weaverse.loadPage({ type: "PRODUCT", handle }),
    // Add other queries here, so that they are loaded in parallel
  ]);

  if (!loadedProduct?.id) {
    throw new Response("product", { status: 404 });
  }
  redirectIfHandleIsLocalized(request, { handle, data: loadedProduct });

  const { product, isRequestedVariantMissing } = await selectRequestedVariant({
    storefront,
    product: loadedProduct,
    selectedOptions,
  });

  // Use Hydrogen/Remix streaming for recommended products
  const recommended = getRecommendedProducts(storefront, product.id);
  const complementary = getComplementaryProducts(storefront, product.id);

  return {
    shop,
    product,
    weaverseData,
    seo: seoPayload.product({ product, url: getRequestUrl(request).href }),
    recommended,
    complementary,
    selectedOptions,
    isRequestedVariantMissing,
  };
}

export const meta = ({ matches }: MetaArgs<typeof loader>) => {
  return seoMetaFromMatches(matches);
};

export default function Product() {
  const { product } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  useSyncSelectionToUrl(product);

  useEffect(() => {
    rememberViewedProduct(product.id);
  }, [product.id]);

  // The provider rehydrates the form only when the loaded variant changes. A
  // selection resolved locally doesn't run the loader, so loading the same
  // variant again (a link back to it) would leave the local selection on
  // screen. In that case the form is remounted from the loaded product.
  const loadedVariantId = product.selectedOrFirstAvailableVariant?.id;
  const [form, setForm] = useState({
    product,
    selectedId: loadedVariantId,
    key: 0,
  });
  if (form.product !== product) {
    const reloaded =
      form.product.id === product.id &&
      form.product.selectedOrFirstAvailableVariant?.id === loadedVariantId;
    setForm({
      product,
      selectedId: loadedVariantId,
      key:
        reloaded && form.selectedId !== loadedVariantId
          ? form.key + 1
          : form.key,
    });
  }

  // A selection updates every section through the product form at once; the
  // URL follows with a client-side replace that keeps the scroll position.
  // A variant the page already loaded needs no loader round trip; one it
  // didn't (`unresolved`) revalidates, and the loader's answer hydrates the
  // form. Combined-listing values link to the other product instead.
  function handleSelect(result: ValidProductSelectionResult<ProductFormData>) {
    setForm((current) => ({
      ...current,
      selectedId: result.selectedVariant?.id,
    }));
    const path = productOptionPath(
      product,
      result.selectedOptions,
      result.selectedVariant?.product?.handle,
      new URLSearchParams(search),
    );
    navigate(localizePath(path, resolveLocale(pathname)), {
      replace: true,
      preventScrollReset: true,
      // The market selector reads it: the loader data may be a variant behind.
      // It also tells the unavailable-variant notice that the shopper picked.
      state: { variantId: result.selectedVariant?.id },
      ...(result.status === "resolved"
        ? { defaultShouldRevalidate: false }
        : {}),
    });
  }

  return (
    <ProductProvider key={form.key} product={product} onSelect={handleSelect}>
      <WeaverseContent />
      <ProductAnalytics product={product} />
    </ProductProvider>
  );
}

function ProductAnalytics({ product }: { product: ProductFormData }) {
  const selectedVariant = useSelectedVariant(product);
  return (
    <ProductView
      products={[
        {
          id: product.id,
          title: product.title,
          price: selectedVariant?.price ?? product.priceRange.minVariantPrice,
          vendor: product.vendor,
          variantId: selectedVariant?.id || "",
          variantTitle: selectedVariant?.title || "",
          quantity: 1,
        },
      ]}
      product={{
        id: product.id,
        title: product.title,
        handle: product.handle,
        selectedOrFirstAvailableVariant: selectedVariant ?? null,
      }}
    />
  );
}

/**
 * Writes the server-selected variant's options into the URL when the URL
 * doesn't carry them yet (a bare `/products/:handle` link, a case-insensitive
 * or partial match), so the address bar always names the variant on screen.
 *
 * This mirrors the request rather than navigating, so it doesn't count as a
 * new page view or revalidate the route. React Router's history state is
 * kept as-is; its own location keeps the original search, which only serves
 * as the base for unrelated params.
 */
function useSyncSelectionToUrl(product: ProductFormData) {
  const variant = product.selectedOrFirstAvailableVariant;

  useEffect(() => {
    if (!variant) {
      return;
    }
    const url = new URL(window.location.href);
    const inSync = variant.selectedOptions.every(
      ({ name, value }) => url.searchParams.get(name) === value,
    );
    if (inSync) {
      return;
    }
    const params = buildProductSelectionSearchParams({
      selectedOptions: variant.selectedOptions,
      optionNames: product.options.map((option) => option.name),
      base: url.searchParams,
    });
    window.history.replaceState(
      window.history.state,
      "",
      `${url.pathname}?${params}${url.hash}`,
    );
  }, [variant, product.options]);
}
