import { createElement, type ReactElement, type ReactNode } from "react";
import { loadAppModule, renderInApp } from "./render-app";

type Input = { name?: string; defaultValue?: unknown };
export type RegisteredComponent = {
  schema: {
    type: string;
    childTypes?: string[];
    settings?: { inputs: Input[] }[];
    presets?: Record<string, unknown>;
  };
};
type Wrapper = (props: Record<string, unknown>) => ReactElement;
type Registry = {
  components: RegisteredComponent[];
  Page: () => ReactElement;
  CartProvider: Wrapper;
  CollectionBrowseProvider: Wrapper;
  ProductProvider: Wrapper;
  TooltipProvider: Wrapper;
  useJudgemeStore: { getInitialState: () => object };
};

export const registry = await loadAppModule<Registry>(
  "../tests/support/component-registry-entry.tsx",
);

// The review list renders nothing until reviews have loaded. The server render
// reads the store's initial state.
Object.assign(registry.useJudgemeStore.getInitialState(), {
  status: "ok",
  data: {
    reviews: [
      {
        id: "1",
        title: "Great",
        body: "Fits well",
        rating: 5,
        created_at: "2020-01-01T00:00:00Z",
        reviewer: { name: "Sam", email: "sam@example.com" },
        pictures: [],
      },
    ],
    totalPage: 1,
    currentPage: 1,
    perPage: 5,
    averageRating: 5,
    totalReviews: 1,
    ratingDistribution: [],
  },
});

export const ITEM_ID = "item-under-test";
/** A setting no component knows: it must never reach the HTML. */
export const LEAK = "leaked-setting";

const MONEY = { amount: "10.0", currencyCode: "USD" };
const IMAGE = { url: "https://cdn.test/i.png", width: 10, height: 10 };
const VARIANT = {
  id: "gid://shopify/ProductVariant/1",
  title: "S",
  availableForSale: true,
  quantityAvailable: 3,
  price: MONEY,
  selectedOptions: [{ name: "Size", value: "S" }],
  product: { handle: "vest", title: "Vest" },
  image: IMAGE,
};
const PRODUCT = {
  id: "gid://shopify/Product/1",
  title: "Vest",
  handle: "vest",
  vendor: "Acme",
  description: "Warm",
  descriptionHtml: "<p>Warm</p>",
  summary: "Warm",
  publishedAt: "2020-01-01T00:00:00Z",
  encodedVariantExistence: "v1_0-1",
  encodedVariantAvailability: "v1_0-1",
  images: { nodes: [IMAGE] },
  media: { nodes: [] },
  badges: [],
  collections: { nodes: [{ title: "Tops", handle: "tops" }] },
  options: [
    {
      name: "Size",
      optionValues: [
        { name: "S", firstSelectableVariant: VARIANT },
        { name: "M", firstSelectableVariant: null },
      ],
    },
  ],
  priceRange: { minVariantPrice: MONEY, maxVariantPrice: MONEY },
  selectedOrFirstAvailableVariant: VARIANT,
  adjacentVariants: [],
  isBundle: {
    requiresComponents: true,
    components: { nodes: [{ productVariant: VARIANT, quantity: 1 }] },
  },
};
const PAGE_INFO = {
  hasNextPage: false,
  hasPreviousPage: false,
  startCursor: null,
  endCursor: null,
};
const PRODUCTS = { nodes: [PRODUCT], pageInfo: PAGE_INFO, filters: [] };
const COLLECTION = {
  id: "gid://shopify/Collection/1",
  title: "Tops",
  handle: "tops",
  description: "Tops",
  descriptionHtml: "Tops",
  image: IMAGE,
  products: PRODUCTS,
  highestPriceProduct: { nodes: [PRODUCT] },
  lowestPriceProduct: { nodes: [PRODUCT] },
};
const ARTICLE = {
  id: "a",
  title: "Story",
  handle: "story",
  contentHtml: "<p>Story</p>",
  excerpt: "Story",
  publishedAt: "2020-01-01T00:00:00Z",
  tags: ["news"],
  author: { name: "Sam" },
  image: IMAGE,
};

/** What the routes' loaders return, for the sections that read it. */
const ROUTE_DATA = {
  layout: { shop: { name: "Acme", primaryDomain: { url: "https://a.test" } } },
  shop: { name: "Acme", shippingPolicy: null, refundPolicy: null },
  product: PRODUCT,
  recommended: { nodes: [PRODUCT] },
  complementary: { nodes: [PRODUCT] },
  collection: COLLECTION,
  collections: { nodes: [COLLECTION], pageInfo: PAGE_INFO },
  products: PRODUCTS,
  appliedFilters: [],
  dataSearch: "",
  blog: { title: "News", handle: "news" },
  articles: [ARTICLE],
  article: ARTICLE,
  relatedArticles: [ARTICLE],
  formattedDate: "1 January 2020",
  page: { id: "p", title: "About", body: "<p>About</p>" },
  swatchesConfigs: { colors: [], images: [] },
};

function defaultSettings({ schema }: RegisteredComponent) {
  const { children: _children, ...presets } = schema.presets ?? {};
  const defaults = (schema.settings ?? [])
    .flatMap(({ inputs }) => inputs)
    .filter(({ name, defaultValue }) => name && defaultValue !== undefined)
    .map(({ name, defaultValue }) => [name, defaultValue]);
  return { ...Object.fromEntries(defaults), ...presets };
}

type RenderOptions = {
  /** Whether the page is open in Studio. */
  isDesignMode?: boolean;
  /** What the component's own loader returned. */
  loaderData?: unknown;
};

/** The HTML of a page holding `component`, inside a parent that accepts it. */
export async function renderComponent(
  component: RegisteredComponent,
  settings: Record<string, unknown> = {},
  { isDesignMode = true, loaderData }: RenderOptions = {},
) {
  const { type } = component.schema;
  const parent = registry.components.find(({ schema }) =>
    schema.childTypes?.includes(type),
  );
  const item = {
    ...defaultSettings(component),
    ...settings,
    id: ITEM_ID,
    type,
    loaderData,
    unknownSetting: LEAK,
    "unknown-setting": LEAK,
    children: [],
  };
  const items: Record<string, unknown>[] = [
    {
      id: "root",
      type: "main",
      children: [{ id: parent ? "parent" : ITEM_ID }],
    },
    item,
  ];
  if (parent) {
    items.push({
      ...defaultSettings(parent),
      id: "parent",
      type: parent.schema.type,
      children: [{ id: ITEM_ID }],
    });
  }
  const weaverseData = {
    page: { id: "page", rootId: "root", items },
    project: { id: "project" },
    configs: {
      projectId: "project",
      isDesignMode,
      requestInfo: { pathname: "/", search: "", queries: {} },
    },
  };

  const wrap = (Provider: Wrapper, props: object, children: ReactNode) =>
    createElement(Provider, { ...props, children });
  return renderInApp(
    { ...ROUTE_DATA, weaverseTheme: { theme: {} }, weaverseData },
    () =>
      wrap(
        registry.CartProvider,
        {},
        wrap(
          registry.ProductProvider,
          { product: PRODUCT },
          wrap(
            registry.CollectionBrowseProvider,
            { id: "1", handle: "tops", productsCount: 1, dataSearch: "" },
            wrap(registry.TooltipProvider, {}, createElement(registry.Page)),
          ),
        ),
      ),
    "/?isDesignMode=true",
  );
}
