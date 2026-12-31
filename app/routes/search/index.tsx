import { gql, type StorefrontApi } from "@shopify/hydrogen";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import { useEffect, useState } from "react";
import type { LoaderFunctionArgs, MetaArgs } from "react-router";
import { data, Form, useLoaderData } from "react-router";
import { seoPayload } from "~/.server/seo";
import { BreadCrumb } from "~/components/breadcrumb";
import { Icon } from "~/components/icon";
import { SearchView } from "~/components/root/analytics-views";
import { Section } from "~/components/section";
import { PRODUCT_CARD_FRAGMENT } from "~/graphql/fragments";
import { CACHE_NONE } from "~/utils/cache";
import { getFeaturedProducts } from "~/utils/featured-products";
import { getPaginationVariables } from "~/utils/pagination";
import { seoMetaFromMatches } from "~/utils/seo";
import { unwrapStorefront } from "~/utils/storefront";
import { ArticlesGrid } from "./articles-grid";
import { CollectionsGrid } from "./collections-grid";
import { NoResults } from "./no-results";
import { PagesList } from "./pages-list";
import { PopularKeywords } from "./popular-searches";
import { ProductsTab } from "./products-tab";
import { SearchTabs } from "./search-tabs";
import { TabNoResults } from "./tab-no-results";
import type {
  ArticleSearchResult,
  PageSearchResult,
  ProductSearchResults,
  SearchCounts,
  SearchType,
} from "./types";
import { getRequestUrl } from "~/utils/request-url";

export async function loader({
  request,
  context: { storefront },
}: LoaderFunctionArgs) {
  const { searchParams } = getRequestUrl(request);
  const searchTerm = searchParams.get("q")?.trim() || "";

  let products: ProductSearchResults = {
    totalCount: 0,
    nodes: [],
    pageInfo: null,
  };
  let articles: ArticleSearchResult[] = [];
  let pages: PageSearchResult[] = [];
  let collections: SearchPageQuery["collections"] = { nodes: [] };

  if (searchTerm) {
    const searchData = unwrapStorefront(
      await storefront.graphql(SEARCH_PAGE_QUERY, {
        variables: {
          searchTerm,
          ...getPaginationVariables(request, { pageBy: 16 }),
        },
        // Shopify only records searches that reach it, and ties each one to the
        // shopper's session.
        cache: CACHE_NONE,
      }),
    );

    products = {
      ...searchData.products,
      nodes: searchData.products.nodes.filter(
        (node) => node.__typename === "Product",
      ),
    };
    articles = searchData.articles.nodes.filter(
      (node) => node.__typename === "Article",
    );
    pages = searchData.pages.nodes.filter((node) => node.__typename === "Page");
    collections = searchData.collections;
  }

  const counts: SearchCounts = {
    products: products.totalCount,
    articles: articles.length,
    pages: pages.length,
    collections: collections?.nodes?.length || 0,
  };

  const totalResults =
    counts.products + counts.articles + counts.pages + counts.collections;
  const hasResults = totalResults > 0;

  let seoDescription = "";
  if (hasResults) {
    seoDescription = `Showing ${totalResults} search results for "${searchTerm}"`;
  } else if (searchTerm) {
    seoDescription = `No results found for "${searchTerm}"`;
  } else {
    seoDescription = "Search our store";
  }

  return data({
    seo: seoPayload.collection({
      url: getRequestUrl(request).href,
      collection: {
        id: "search",
        title: "Search",
        handle: "search",
        description: "Search results",
        seo: { title: "Search", description: seoDescription },
        products,
      },
    }),
    searchTerm,
    products,
    articles,
    pages,
    collections: collections?.nodes || [],
    counts,
    recommendations: hasResults
      ? Promise.resolve(null)
      : getFeaturedProducts(storefront),
  });
}

export const meta = ({ matches }: MetaArgs<typeof loader>) => {
  return seoMetaFromMatches(matches);
};

export default function Search() {
  const {
    searchTerm,
    products,
    articles,
    pages,
    collections,
    counts,
    recommendations,
  } = useLoaderData<typeof loader>();
  const { t } = useTranslation();
  const [searchKey, setSearchKey] = useState(searchTerm);
  const [activeTab, setActiveTab] = useState<SearchType>("products");

  useEffect(() => {
    setSearchKey(searchTerm);
  }, [searchTerm]);

  const totalResults =
    counts.products + counts.articles + counts.pages + counts.collections;
  const hasAnyResults = totalResults > 0;

  function renderTabContent() {
    switch (activeTab) {
      case "products":
        return (
          <ProductsTab
            products={products}
            productsCount={counts.products}
            searchTerm={searchTerm}
          />
        );

      case "articles":
        if (counts.articles === 0) {
          return <TabNoResults type="articles" searchTerm={searchTerm} />;
        }
        return <ArticlesGrid articles={articles} />;

      case "pages":
        if (counts.pages === 0) {
          return <TabNoResults type="pages" searchTerm={searchTerm} />;
        }
        return <PagesList pages={pages} />;

      case "collections":
        if (counts.collections === 0) {
          return <TabNoResults type="collections" searchTerm={searchTerm} />;
        }
        return <CollectionsGrid collections={collections} />;

      default:
        return null;
    }
  }

  return (
    <Section width="fixed" verticalPadding="medium">
      <BreadCrumb className="justify-center" page={t("search.title")} />
      <h4 className="mt-4 mb-2.5 text-center font-medium">
        {t("search.title")}
      </h4>
      <Form
        method="get"
        className="border-line mx-auto mt-6 mb-4 flex w-175 max-w-[90vw] items-center gap-3 rounded-xl border px-3"
      >
        <Icon
          name="magnifying-glass"
          className="h-5 w-5 shrink-0 text-gray-500"
        />
        <input
          className="h-full w-full min-w-0 border-none py-4 focus:ring-0 focus:outline-hidden focus-visible:outline-hidden"
          value={searchKey}
          onChange={(e) => setSearchKey(e.target.value)}
          name="q"
          placeholder={t("search.placeholder")}
          type="search"
        />
        <button
          type="button"
          className="shrink-0 p-1 text-gray-500"
          aria-label={t("accessibility.clearSearch")}
          onClick={() => setSearchKey("")}
        >
          <Icon name="x" className="h-5 w-5" />
        </button>
        <button
          type="submit"
          aria-label={t("search.title")}
          className="shrink-0 rounded-full p-1.5 text-gray-700 hover:bg-gray-100 focus-visible:bg-gray-100"
        >
          <Icon name="arrow-elbow-down-left" className="h-5 w-5" />
        </button>
      </Form>
      <PopularKeywords />

      {hasAnyResults ? (
        <div className="mt-8 space-y-8">
          <SearchTabs
            counts={counts}
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />
          <div className="min-h-100">{renderTabContent()}</div>
        </div>
      ) : (
        <NoResults searchTerm={searchTerm} recommendations={recommendations} />
      )}

      <SearchView searchTerm={searchTerm || ""} searchResults={products} />
    </Section>
  );
}

const SEARCH_PAGE_QUERY = gql(
  `
  query searchPage(
    $country: CountryCode
    $endCursor: String
    $first: Int
    $language: LanguageCode
    $last: Int
    $searchTerm: String!
    $startCursor: String
  ) @inContext(country: $country, language: $language) {
    products: search(
      first: $first
      last: $last
      before: $startCursor
      after: $endCursor
      query: $searchTerm
      types: [PRODUCT]
    ) {
      totalCount
      nodes {
        __typename
        ... on Product {
          trackingParameters
          ...ProductCard
        }
      }
      pageInfo {
        startCursor
        endCursor
        hasNextPage
        hasPreviousPage
      }
    }

    articles: search(first: 20, query: $searchTerm, types: [ARTICLE]) {
      nodes {
        __typename
        ... on Article {
          id
          title
          handle
          trackingParameters
          image {
            url
            altText
            width
            height
          }
          publishedAt
          excerpt
          blog {
            handle
            title
          }
        }
      }
    }

    pages: search(first: 20, query: $searchTerm, types: [PAGE]) {
      nodes {
        __typename
        ... on Page {
          id
          title
          handle
          trackingParameters
          body
        }
      }
    }

    # Shopify's search query doesn't return collections.
    collections(first: 20, query: $searchTerm, sortKey: RELEVANCE) {
      nodes {
        id
        title
        handle
        image {
          url
          altText
          width
          height
        }
      }
    }
  }
`,
  [PRODUCT_CARD_FRAGMENT],
);

export type SearchPageQuery = StorefrontApi.ResultOf<typeof SEARCH_PAGE_QUERY>;
