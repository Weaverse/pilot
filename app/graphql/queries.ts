import { gql, type StorefrontApi } from "@shopify/hydrogen";
import {
  MEDIA_FRAGMENT,
  PRODUCT_OPTION_FRAGMENT,
  PRODUCT_VARIANT_FRAGMENT,
} from "~/graphql/fragments";

export const PRODUCT_QUERY = gql(
  `
  query product(
    $country: CountryCode
    $language: LanguageCode
    $handle: String!
    $selectedOptions: [SelectedOptionInput!]!
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      id
      title
      vendor
      handle
      publishedAt
      descriptionHtml
      description
      summary: description(truncateAt: 200)
      requiresSellingPlan
      encodedVariantExistence
      encodedVariantAvailability
      featuredImage {
        id
        url
        altText
        width
        height
      }
      priceRange {
        minVariantPrice {
          amount
          currencyCode
        }
        maxVariantPrice {
          amount
          currencyCode
        }
      }
      badges: metafields(identifiers: [
        { namespace: "custom", key: "best_seller" }
      ]) {
        key
        namespace
        value
      }
      options {
        ...ProductOption
      }
      selectedOrFirstAvailableVariant(selectedOptions: $selectedOptions, ignoreUnknownOptions: true, caseInsensitiveMatch: true) {
        ...ProductVariant
      }
      adjacentVariants(selectedOptions: $selectedOptions, ignoreUnknownOptions: true, caseInsensitiveMatch: true) {
        ...ProductVariant
      }
      # Check if the product is a bundle
      isBundle: selectedOrFirstAvailableVariant(ignoreUnknownOptions: true, selectedOptions: { name: "", value: ""}) {
        ...on ProductVariant {
          requiresComponents
          components(first: 100) {
             nodes {
                productVariant {
                  ...ProductVariant
                }
                quantity
             }
          }
          groupedBy(first: 100) {
            nodes {
                id
              }
            }
          }
      }
      media(first: 50) {
        nodes {
          ...Media
        }
      }
      collections(first: 5) {
        nodes {
          title
          handle
        }
      }
      seo {
        description
        title
      }
    }
    shop {
      name
      primaryDomain {
        url
      }
      shippingPolicy {
        body
        handle
      }
      refundPolicy {
        body
        handle
      }
    }
  }
`,
  [MEDIA_FRAGMENT, PRODUCT_OPTION_FRAGMENT],
);

/** Only what matching a link's options needs, so 250 variants stay cheap. */
export const VARIANT_OPTIONS_QUERY = gql(`
  query variantOptions(
    $country: CountryCode
    $language: LanguageCode
    $handle: String!
    $after: String
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      variants(first: 250, after: $after) {
        nodes {
          availableForSale
          selectedOptions {
            name
            value
          }
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
`);

export const PRODUCT_VARIANTS_QUERY = gql(
  `
  query productVariants(
    $country: CountryCode
    $language: LanguageCode
    $handle: String!
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      variants(first: 250) {
        nodes {
          ...ProductVariant
        }
      }
    }
  }
`,
  [PRODUCT_VARIANT_FRAGMENT],
);

export type ProductQuery = StorefrontApi.ResultOf<typeof PRODUCT_QUERY>;
export type ProductVariantsQuery = StorefrontApi.ResultOf<
  typeof PRODUCT_VARIANTS_QUERY
>;
