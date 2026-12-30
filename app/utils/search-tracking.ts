/**
 * The query string of a link to a search result: Shopify's
 * `trackingParameters` (`_pos`, `_sid`, `_ss`), which attribute a sale to the
 * search that led to it, then the link's own `params`.
 */
export function searchResultQuery(
  trackingParameters: string | null | undefined,
  params?: string,
) {
  const query = [trackingParameters, params].filter(Boolean).join("&");
  return query ? `?${query}` : "";
}
