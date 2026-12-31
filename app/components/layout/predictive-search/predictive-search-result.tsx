import type { MoneyV2 } from "@shopify/hydrogen/storefront-api-types";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import { Image } from "~/components/image";
import { Link } from "~/components/link";
import { VariantPrices } from "~/components/product/variant-prices";
import { RevealUnderline } from "~/components/reveal-underline";
import type { ProductVariantFragment } from "~/graphql/fragments";
import type {
  NormalizedPredictiveSearchResultItem,
  NormalizedPredictiveSearchResults,
} from "~/types/predictive-search";

type SearchResultTypeProps = {
  items?: NormalizedPredictiveSearchResultItem[];
  type: NormalizedPredictiveSearchResults[number]["type"];
};

export function PredictiveSearchResult({ items, type }: SearchResultTypeProps) {
  const { t } = useTranslation();
  const typeLabel = t(`search.types.${type}`);

  return (
    <div key={type} className="predictive-search-result flex flex-col gap-4">
      <div className="border-line-subtle border-b pb-3 font-bold uppercase">
        {typeLabel}
      </div>
      {items?.length ? (
        <ul
          className={clsx(
            type === "queries" && "space-y-1",
            type === "articles" && "space-y-3",
            type === "products" && "space-y-4",
          )}
        >
          {items.map((item: NormalizedPredictiveSearchResultItem) => (
            <SearchResultItem item={item} key={item.id} />
          ))}
        </ul>
      ) : (
        <div className="text-body-subtle">
          {t("search.noneAvailable", { type: typeLabel })}
        </div>
      )}
    </div>
  );
}

type SearchResultItemProps = {
  item: NormalizedPredictiveSearchResultItem;
};

function SearchResultItem({
  item: {
    id,
    __typename,
    image,
    compareAtPrice,
    price,
    title,
    url,
    vendor,
    styledTitle,
  },
}: SearchResultItemProps) {
  const { t } = useTranslation();
  return (
    <li key={id}>
      <Link
        className="flex gap-4"
        to={
          __typename === "SearchQuerySuggestion" || !url
            ? `/search?q=${id}`
            : url
        }
        data-type={__typename}
      >
        {__typename === "Product" && (
          <div className="h-20 w-20 shrink-0">
            {image?.url && (
              <Image
                alt={image.altText ?? ""}
                src={image.url}
                width={200}
                aspectRatio="1/1"
              />
            )}
          </div>
        )}
        <div className="space-y-1">
          {vendor && (
            <div className="text-body-subtle text-sm">
              {t("search.byVendor", { vendor })}
            </div>
          )}
          {styledTitle ? (
            <RevealUnderline as="div">
              <span dangerouslySetInnerHTML={{ __html: styledTitle }} />
            </RevealUnderline>
          ) : (
            <div
              className={clsx(
                __typename === "Product" ? "line-clamp-1" : "line-clamp-2",
              )}
            >
              <RevealUnderline>{title}</RevealUnderline>
            </div>
          )}
          <VariantPrices
            variant={
              {
                price: price as MoneyV2,
                compareAtPrice: compareAtPrice as MoneyV2,
              } as ProductVariantFragment
            }
            className="pt-1 text-sm"
          />
        </div>
      </Link>
    </li>
  );
}
