import type { SearchPageQuery } from "./index";

export type SearchType = "products" | "articles" | "pages" | "collections";

type ProductSearchResult = Extract<
  SearchPageQuery["products"]["nodes"][number],
  { __typename: "Product" }
>;

export type ArticleSearchResult = Extract<
  SearchPageQuery["articles"]["nodes"][number],
  { __typename: "Article" }
>;

export type PageSearchResult = Extract<
  SearchPageQuery["pages"]["nodes"][number],
  { __typename: "Page" }
>;

export interface ProductSearchResults {
  /** All matches, not only the ones on this page. */
  totalCount: number;
  nodes: ProductSearchResult[];
  pageInfo: SearchPageQuery["products"]["pageInfo"] | null;
}

export interface CollectionSearchResult {
  id: string;
  title: string;
  handle: string;
  image?: {
    url: string;
    altText?: string;
    width?: number;
    height?: number;
  };
}

export interface SearchCounts {
  products: number;
  articles: number;
  pages: number;
  collections: number;
}
