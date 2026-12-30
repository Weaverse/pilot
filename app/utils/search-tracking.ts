/**
 * Query string for a search result's link: Shopify's `trackingParameters`
 * (they attribute the sale to the search) followed by the link's own params.
 */
export function withTrackingParams(
  trackingParameters: string | null | undefined,
  params?: string,
) {
  const query = [trackingParameters, params].filter(Boolean).join("&");
  return query ? `?${query}` : "";
}
