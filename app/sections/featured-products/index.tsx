import { gql } from "@shopify/hydrogen";
import {
  type InspectorGroup,
  type WeaverseComponentLoaderArgs,
  createSchema,
  type WeaverseCollection,
  type WeaverseProduct,
} from "@weaverse/hydrogen/react-router";
import type { SectionProps } from "~/components/section";
import { layoutInputs, Section } from "~/components/section";
import { PRODUCT_CARD_FRAGMENT } from "~/graphql/fragments";
import { CACHE_DEFAULT } from "~/utils/cache";
import { getFeaturedProducts } from "~/utils/featured-products";
import { unwrapStorefront } from "~/utils/storefront";

export interface FeaturedProductsSectionData {
  selectionMethod: "auto" | "collection" | "manual";
  collection?: WeaverseCollection;
  products?: WeaverseProduct[];
}

interface FeaturedProductsProps
  extends
    SectionProps<FeaturedProductsLoaderData>,
    FeaturedProductsSectionData {}

export default function FeaturedProducts(props: FeaturedProductsProps) {
  const {
    loaderData,
    selectionMethod,
    collection,
    products,
    children,
    ...rest
  } = props;
  return <Section {...rest}>{children}</Section>;
}

const COLLECTION_PRODUCTS_QUERY = gql(
  `
  query collectionProducts($country: CountryCode, $language: LanguageCode, $handle: String!)
  @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      products(first: 16) {
        nodes {
          ...ProductCard
        }
      }
    }
  }
`,
  [PRODUCT_CARD_FRAGMENT],
);

const PRODUCTS_BY_IDS_QUERY = gql(
  `
  query productsByIds($country: CountryCode, $language: LanguageCode, $ids: [ID!]!)
  @inContext(country: $country, language: $language) {
    nodes(ids: $ids) {
      ... on Product {
        ...ProductCard
      }
    }
  }
`,
  [PRODUCT_CARD_FRAGMENT],
);

export type FeaturedProductsLoaderData = Awaited<ReturnType<typeof loader>>;

export const loader = async ({
  data,
  weaverse,
}: WeaverseComponentLoaderArgs<FeaturedProductsSectionData>) => {
  const { selectionMethod = "auto", collection, products } = data;

  // Nothing selected yet: placeholder cards, never the store's own products.
  if (
    (selectionMethod === "collection" && !collection?.handle) ||
    (selectionMethod === "manual" && !products?.length)
  ) {
    return { products: { nodes: [] }, isPlaceholder: true };
  }

  if (selectionMethod === "collection") {
    const result = unwrapStorefront(
      await weaverse.storefront.graphql(COLLECTION_PRODUCTS_QUERY, {
        // `$country`/`$language` are Hydrogen's to fill, from the storefront
        // client's closure — the Shopify provider enum. `weaverse.storefront.
        // i18n.language` is the market's public code, and bare `ZH` resolves
        // to English.
        variables: { handle: collection.handle },
        cache: CACHE_DEFAULT,
      }),
    );
    return {
      products: {
        nodes: result.collection?.products.nodes || [],
      },
      isPlaceholder: false,
    };
  }

  if (selectionMethod === "manual") {
    const ids = products.map(
      (product) => `gid://shopify/Product/${product.id}`,
    );
    const { nodes } = unwrapStorefront(
      await weaverse.storefront.graphql(PRODUCTS_BY_IDS_QUERY, {
        variables: { ids },
        cache: CACHE_DEFAULT,
      }),
    );
    return {
      products: {
        nodes: nodes.filter(Boolean),
      },
      isPlaceholder: false,
    };
  }

  // Default: auto selection (best selling products)
  const { featuredProducts } = await getFeaturedProducts(weaverse.storefront);
  return { products: featuredProducts, isPlaceholder: false };
};

/** Shared with the tabbed products section's tabs. */
export const productSelectionInputs: InspectorGroup["inputs"] = [
  {
    type: "select",
    name: "selectionMethod",
    label: "Source",
    configs: {
      options: [
        { value: "auto", label: "Auto (best selling)" },
        { value: "collection", label: "From a collection" },
        { value: "manual", label: "Manual selection" },
      ],
    },
    defaultValue: "auto",
    shouldRevalidate: true,
  },
  {
    type: "collection",
    name: "collection",
    label: "Select collection",
    shouldRevalidate: true,
    condition: (data: FeaturedProductsSectionData) =>
      data.selectionMethod === "collection",
  },
  {
    type: "product-list",
    name: "products",
    label: "Select products",
    shouldRevalidate: true,
    condition: (data: FeaturedProductsSectionData) =>
      data.selectionMethod === "manual",
  },
];

export const schema = createSchema({
  type: "featured-products",
  title: "Featured products",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0728/0410/6547/files/featured-products.v2.webp?v=1797482863",
  childTypes: ["featured-products-items", "heading", "subheading", "paragraph"],
  settings: [
    { group: "Product selection", inputs: productSelectionInputs },
    {
      group: "Layout",
      inputs: layoutInputs,
    },
  ],
  presets: {
    gap: 32,
    selectionMethod: "manual",
    children: [
      { type: "heading", content: "Featured products" },
      { type: "featured-products-items" },
    ],
  },
});
