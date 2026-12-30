export type SearchType = "products" | "articles" | "pages" | "collections";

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
