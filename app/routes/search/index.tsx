import { gql, type StorefrontApi } from "@shopify/hydrogen";
import { useEffect, useState } from "react";
import type { LoaderFunctionArgs, MetaArgs } from "react-router";
import { data, Form, useLoaderData } from "react-router";
import { seoPayload } from "~/.server/seo";
import { BreadCrumb } from "~/components/breadcrumb";
import { Icon } from "~/components/icon";
import { SearchView } from "~/components/root/analytics-views";
import { Section } from "~/components/section";
import { PRODUCT_CARD_FRAGMENT } from "~/graphql/fragments";
import { CACHE_DEFAULT } from "~/utils/cache";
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
import type { SearchCounts, SearchType } from "./types";
import { getRequestUrl } from "~/utils/request-url";

export async function loader({
  request,
  context: { storefront },
}: LoaderFunctionArgs) {
  const { searchParams } = getRequestUrl(request);
  const searchTerm = searchParams.get("q")?.trim() ?? "";

  let products: SearchProducts = {
    nodes: [],
    pageInfo: {
      startCursor: null,
      endCursor: null,
      hasNextPage: false,
      hasPreviousPage: false,
    },
    totalCount: 0,
  };
  let articles: SearchArticle[] = [];
  let pages: SearchPage[] = [];
  let collections: SearchPageQuery["collections"]["nodes"] = [];

  if (searchTerm) {
    const results = unwrapStorefront(
      await storefront.graphql(SEARCH_PAGE_QUERY, {
        variables: {
          searchTerm,
          // `search` returns no collections; their own query matches titles.
          collectionQuery: `title:*${searchTerm}*`,
          ...getPaginationVariables(request, { pageBy: 16 }),
        },
        cache: CACHE_DEFAULT,
      }),
    );

    products = {
      ...results.products,
      nodes: results.products.nodes.filter(isProduct),
    };
    articles = results.articles.nodes.filter(isArticle);
    pages = results.pages.nodes.filter(isPage);
    collections = results.collections.nodes;
  }

  const counts: SearchCounts = {
    // Every match, not only the page loaded so far.
    products: products.totalCount,
    articles: articles.length,
    pages: pages.length,
    collections: collections.length,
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
    collections,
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
      <BreadCrumb className="justify-center" page="Search" />
      <h4 className="mt-4 mb-2.5 text-center font-medium">Search</h4>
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
          placeholder="Search our store..."
          type="search"
        />
        <button
          type="button"
          className="shrink-0 p-1 text-gray-500"
          onClick={() => setSearchKey("")}
        >
          <Icon name="x" className="h-5 w-5" />
        </button>
        <button
          type="submit"
          aria-label="Search"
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
    $collectionQuery: String
    $startCursor: String
  ) @inContext(country: $country, language: $language) {
    products: search(
      query: $searchTerm
      types: [PRODUCT]
      first: $first
      last: $last
      before: $startCursor
      after: $endCursor
    ) {
      totalCount
      nodes {
        __typename
        ... on Product {
          ...ProductCard
          trackingParameters
        }
      }
      pageInfo {
        startCursor
        endCursor
        hasNextPage
        hasPreviousPage
      }
    }

    articles: search(query: $searchTerm, types: [ARTICLE], first: 20) {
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
          contentHtml
          blog {
            handle
            title
          }
        }
      }
    }

    pages: search(query: $searchTerm, types: [PAGE], first: 20) {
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

    collections(first: 20, query: $collectionQuery, sortKey: RELEVANCE) {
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

type SearchPageQuery = StorefrontApi.ResultOf<typeof SEARCH_PAGE_QUERY>;
type SearchNode = SearchPageQuery["products"]["nodes"][number];
type SearchProduct = Extract<SearchNode, { __typename: "Product" }>;

export type SearchProducts = Omit<SearchPageQuery["products"], "nodes"> & {
  nodes: SearchProduct[];
};
export type SearchArticle = Extract<
  SearchPageQuery["articles"]["nodes"][number],
  { __typename: "Article" }
>;
export type SearchPage = Extract<
  SearchPageQuery["pages"]["nodes"][number],
  { __typename: "Page" }
>;

function isProduct(node: SearchNode): node is SearchProduct {
  return node.__typename === "Product";
}

function isArticle(
  node: SearchPageQuery["articles"]["nodes"][number],
): node is SearchArticle {
  return node.__typename === "Article";
}

function isPage(
  node: SearchPageQuery["pages"]["nodes"][number],
): node is SearchPage {
  return node.__typename === "Page";
}
