import { useTranslation } from "@weaverse/hydrogen/react-router";
import { Suspense } from "react";
import { Await } from "react-router";
import { ProductCard } from "~/components/product-card";
import { Swimlane } from "~/components/swimlane";
import type { FeaturedProductsData } from "~/utils/featured-products";

export function NoResults({
  searchTerm,
  recommendations,
}: {
  searchTerm: string;
  recommendations: Promise<null | FeaturedProductsData>;
}) {
  const { t } = useTranslation();
  return (
    <>
      {searchTerm && (
        <h3 className="my-10 flex flex-col items-center justify-center text-xl lg:my-16">
          {t("search.noResults", { term: searchTerm })}
        </h3>
      )}
      <Suspense>
        <Await
          errorElement={t("search.problemLoadingProducts")}
          resolve={recommendations}
        >
          {(data) => {
            if (!data) {
              return null;
            }
            const { featuredProducts } = data;
            return (
              <div className="space-y-6 pt-20">
                <h5>{t("search.trendingProducts")}</h5>
                <Swimlane>
                  {featuredProducts.nodes.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      className="w-80 snap-start"
                    />
                  ))}
                </Swimlane>
              </div>
            );
          }}
        </Await>
      </Suspense>
    </>
  );
}
