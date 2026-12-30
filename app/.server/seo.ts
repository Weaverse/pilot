import type {
  Article,
  Blog,
  Page,
  Product,
  ShopPolicy,
} from "@shopify/hydrogen/storefront-api-types";
import type { BreadcrumbList, CollectionPage, Offer } from "schema-dts";
import type { ProductQuery } from "~/graphql/queries";
import { alternateLinks, localizePath, resolveLocale } from "~/utils/locale";
import type { SeoConfig } from "~/utils/seo-meta";

type BrandImage = {
  image?: {
    url: string;
    width?: number | null;
    height?: number | null;
    altText?: string | null;
  } | null;
} | null;

/** The root layout query's `Shop` fields this module reads. */
type ShopFragment = {
  name: string;
  description?: string | null;
  brand?: { logo?: BrandImage; coverImage?: BrandImage } | null;
};

/** The absolute URL of `path` in the market of the page at `url`. */
function marketUrl(path: string, url: string) {
  const { origin, pathname } = new URL(url);
  return origin + localizePath(path, resolveLocale(pathname));
}

type ProductData = NonNullable<ProductQuery["product"]>;

function root({
  shop,
  url,
}: {
  shop: ShopFragment;
  url: Request["url"];
}): SeoConfig {
  const { origin, pathname } = new URL(url);
  // Each market's URL is its own canonical; the full set is advertised via
  // hreflang so the markets are not read as duplicates of one another.
  const marketHome = origin + localizePath("/", resolveLocale(pathname));
  // Share image for pages without their own: the shop's brand cover image
  // (Shopify admin > Settings > Brand), else its logo.
  const shareImage = shop.brand?.coverImage?.image ?? shop.brand?.logo?.image;

  return {
    title: shop?.name,
    titleTemplate: shop?.name ? `%s | ${shop.name}` : "%s",
    description: truncate(shop?.description ?? ""),
    handle: "@weaverse",
    type: "website",
    siteName: shop?.name,
    media: shareImage && {
      type: "image",
      url: shareImage.url,
      width: shareImage.width,
      height: shareImage.height,
      altText: shareImage.altText || shop.name,
    },
    url,
    alternates: alternateLinks(pathname, origin),
    robots: {
      noIndex: false,
      noFollow: false,
    },
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: shop.name,
      logo: shop.brand?.logo?.image?.url,
      sameAs: [
        "https://twitter.com/weaverseio",
        "https://facebook.com/weaverse",
        "https://instagram.com/weaverse.io",
        "https://youtube.com/@weaverse",
      ],
      // The organization's storefront for this market, not the current page.
      url: marketHome,
      potentialAction: {
        "@type": "SearchAction",
        target: `${marketHome.replace(/\/$/, "")}/search?q={search_term}`,
        query: "required name='search_term'",
      },
    },
  };
}

function home({
  shop,
}: {
  shop?: Pick<ShopFragment, "name" | "description">;
}): SeoConfig {
  return {
    title: "Home",
    titleTemplate: shop?.name ? `%s | ${shop.name}` : "%s",
    description: truncate(shop?.description ?? ""),
    robots: {
      noIndex: false,
      noFollow: false,
    },
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: "Home page",
    },
  };
}

function productJsonLd({
  product: productData,
  selectedVariant,
  url,
}: {
  product: ProductData;
  selectedVariant: ProductData["selectedOrFirstAvailableVariant"];
  url: Request["url"];
}): SeoConfig["jsonLd"] {
  const description = truncate(
    productData?.seo?.description ?? productData?.description,
  );

  // Create offers array from adjacent variants
  const offers: Offer[] = [];
  if (productData?.adjacentVariants) {
    for (const variant of productData.adjacentVariants) {
      const variantUrl = new URL(url);
      for (const option of variant.selectedOptions) {
        variantUrl.searchParams.set(option.name, option.value);
      }
      const availability = variant.availableForSale
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock";

      offers.push({
        "@type": "Offer",
        availability,
        price: Number.parseFloat(variant.price.amount),
        priceCurrency: variant.price.currencyCode,
        sku: variant?.sku ?? "",
        url: variantUrl.toString(),
      });
    }
  }

  // If no adjacent variants, add the selected variant
  if (offers.length === 0 && selectedVariant) {
    const availability = selectedVariant.availableForSale
      ? "https://schema.org/InStock"
      : "https://schema.org/OutOfStock";

    offers.push({
      "@type": "Offer",
      availability,
      price: Number.parseFloat(selectedVariant.price.amount),
      priceCurrency: selectedVariant.price.currencyCode,
      sku: selectedVariant?.sku ?? "",
      url,
    });
  }

  return [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Products",
          item: marketUrl("/products", url),
        },
        {
          "@type": "ListItem",
          position: 2,
          name: productData.title,
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "Product",
      brand: {
        "@type": "Brand",
        name: productData.vendor,
      },
      description,
      image: [selectedVariant?.image?.url ?? ""],
      name: productData.title,
      offers,
      sku: selectedVariant?.sku ?? "",
      url,
    },
  ];
}

function product({
  product: productData,
  url,
}: {
  product: ProductData;
  url: Request["url"];
}): SeoConfig {
  const description = truncate(
    productData?.seo?.description ?? productData?.description ?? "",
  );
  const selectedVariant = productData?.selectedOrFirstAvailableVariant;
  const image = selectedVariant?.image ?? productData?.featuredImage;
  return {
    title: productData?.seo?.title ?? productData?.title,
    description,
    type: "product",
    media: image && {
      type: "image",
      url: image.url,
      width: image.width,
      height: image.height,
      altText: image.altText || productData.title,
    },
    jsonLd: productJsonLd({ product: productData, selectedVariant, url }),
  };
}

type CollectionRequiredFields = {
  id: string;
  handle: string;
  title: string;
  description?: string;
  seo: {
    title?: string;
    description?: string;
  };
  image?: {
    url: string;
    height?: number;
    width?: number;
    altText?: string;
  } | null;
  products: { nodes: Pick<Product, "handle">[] };
};

function collectionJsonLd({
  url,
  collection: collectionData,
}: {
  url: Request["url"];
  collection: CollectionRequiredFields;
}): SeoConfig["jsonLd"] {
  const itemListElement: CollectionPage["mainEntity"] =
    collectionData.products.nodes.map((prod, index) => {
      return {
        "@type": "ListItem",
        position: index + 1,
        url: marketUrl(`/products/${prod.handle}`, url),
      };
    });

  return [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Collections",
          item: marketUrl("/collections", url),
        },
        {
          "@type": "ListItem",
          position: 2,
          name: collectionData.title,
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: collectionData?.seo?.title ?? collectionData?.title ?? "",
      description: truncate(
        collectionData?.seo?.description ?? collectionData?.description ?? "",
      ),
      image: collectionData?.image?.url,
      url,
      mainEntity: {
        "@type": "ItemList",
        itemListElement,
      },
    },
  ];
}

function collection({
  collection: collectionData,
  url,
}: {
  collection: CollectionRequiredFields;
  url: Request["url"];
}): SeoConfig {
  return {
    title: collectionData?.seo?.title || collectionData?.title,
    description: truncate(
      collectionData?.seo?.description ?? collectionData?.description ?? "",
    ),
    titleTemplate: "%s | Collection",
    url,
    media: {
      type: "image",
      url: collectionData?.image?.url,
      height: collectionData?.image?.height,
      width: collectionData?.image?.width,
      altText: collectionData?.image?.altText || collectionData?.title,
    },
    jsonLd: collectionJsonLd({ collection: collectionData, url }),
  };
}

type CollectionListRequiredFields = { nodes: Pick<Product, "handle">[] };

function collectionsJsonLd({
  url,
  collections,
}: {
  url: Request["url"];
  collections: CollectionListRequiredFields;
}): SeoConfig["jsonLd"] {
  const itemListElement: CollectionPage["mainEntity"] = collections.nodes.map(
    (col, index) => {
      return {
        "@type": "ListItem",
        position: index + 1,
        url: marketUrl(`/collections/${col.handle}`, url),
      };
    },
  );

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Collections",
    description: "All collections",
    url,
    mainEntity: {
      "@type": "ItemList",
      itemListElement,
    },
  };
}

function listCollections({
  collections,
  url,
}: {
  collections: CollectionListRequiredFields;
  url: Request["url"];
}): SeoConfig {
  return {
    title: "Collections",
    titleTemplate: "%s | Collections",
    description: "All hydrogen collections",
    url,
    jsonLd: collectionsJsonLd({ collections, url }),
  };
}

function article({
  article: articleData,
  url,
}: {
  article: Pick<
    Article,
    "title" | "contentHtml" | "seo" | "publishedAt" | "excerpt"
  > & {
    image?: null | Pick<
      NonNullable<Article["image"]>,
      "url" | "height" | "width" | "altText"
    >;
  };
  url: Request["url"];
}): SeoConfig {
  return {
    title: articleData?.seo?.title ?? articleData?.title,
    description: truncate(articleData?.seo?.description ?? ""),
    titleTemplate: "%s | Journal",
    url,
    type: "article",
    media: {
      type: "image",
      url: articleData?.image?.url,
      height: articleData?.image?.height,
      width: articleData?.image?.width,
      altText: articleData?.image?.altText || articleData?.title,
    },
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Article",
      alternativeHeadline: articleData.title,
      articleBody: articleData.contentHtml,
      datePublished: articleData?.publishedAt,
      description: truncate(
        articleData?.seo?.description || articleData?.excerpt || "",
      ),
      headline: articleData?.seo?.title || "",
      image: articleData?.image?.url,
      url,
    },
  };
}

function blog({
  blog: blogData,
  url,
}: {
  blog: Pick<Blog, "seo" | "title">;
  url: Request["url"];
}): SeoConfig {
  return {
    title: blogData?.seo?.title || blogData?.title,
    description: truncate(blogData?.seo?.description || ""),
    titleTemplate: "%s | Blog",
    url,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Blog",
      name: blogData?.seo?.title || blogData?.title || "",
      description: blogData?.seo?.description || "",
      url,
    },
  };
}

function page({
  page: pageData,
  url,
}: {
  page: Pick<Page, "title" | "seo">;
  url: Request["url"];
}): SeoConfig {
  return {
    description: truncate(pageData?.seo?.description || ""),
    title: pageData?.seo?.title ?? pageData?.title,
    titleTemplate: "%s | Page",
    url,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: pageData.title,
    },
  };
}

function policy({
  policy: policyData,
  url,
}: {
  policy: Pick<ShopPolicy, "title" | "body">;
  url: Request["url"];
}): SeoConfig {
  return {
    description: truncate(policyData?.body ?? ""),
    title: policyData?.title,
    titleTemplate: "%s | Policy",
    url,
  };
}

function policies({
  policies: policiesData,
  shop,
  url,
}: {
  policies: Pick<ShopPolicy, "title" | "handle">[];
  shop?: Pick<ShopFragment, "name">;
  url: Request["url"];
}): SeoConfig {
  // Reflect the connected shop in policy SEO; fall back to a generic label only
  // when the shop has no name configured.
  const description = shop?.name
    ? `${shop.name} store policies`
    : "Store policies";
  const itemListElement: BreadcrumbList["itemListElement"] = policiesData
    .filter(Boolean)
    .map((pol, index) => {
      return {
        "@type": "ListItem",
        position: index + 1,
        name: pol.title,
        item: marketUrl(`/policies/${pol.handle}`, url),
      };
    });
  return {
    title: "Policies",
    titleTemplate: "%s | Policies",
    description,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement,
      },
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        description,
        name: "Policies",
        url,
      },
    ],
  };
}

export const seoPayload = {
  article,
  blog,
  collection,
  home,
  listCollections,
  page,
  policies,
  policy,
  product,
  root,
};

/**
 * Truncate a string to a given length, adding an ellipsis if it was truncated
 * @param str - The string to truncate
 * @param num - The maximum length of the string
 * @returns The truncated string
 * @example
 * ```js
 * truncate('Hello world', 5) // 'Hello...'
 * ```
 */
function truncate(str: string, num = 155): string {
  if (typeof str !== "string") {
    return "";
  }
  if (str.length <= num) {
    return str;
  }
  return `${str.slice(0, num - 3)}...`;
}
