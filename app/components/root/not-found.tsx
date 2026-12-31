import { useEffect } from "react";
import { useFetcher } from "react-router";
import { BreadCrumb } from "~/components/breadcrumb";
import Link from "~/components/link";
import { ProductCard } from "~/components/product-card";
import { Section } from "~/components/section";
import { Swimlane } from "~/components/swimlane";
import { usePrefixPathWithLocale } from "~/hooks/use-prefix-path-with-locale";
import type { FeaturedProductsData } from "~/utils/featured-products";

export function NotFound({ type = "page" }: { type?: string }) {
  return (
    <Section width="fixed" verticalPadding="medium">
      <div className="space-y-4 py-20">
        <BreadCrumb className="justify-center" page="404" homeLabel="Home" />
        <h4 className="mt-4 mb-2.5 text-center font-medium">
          We’ve lost this {type}
        </h4>
        <p className="mx-auto pt-1 text-center lg:w-1/2">
          We couldn’t find the {type} you’re looking for. It may have been
          removed, had its name changed, or is temporarily unavailable.
        </p>
        <div className="pt-10">
          <h5 className="text-center text-xl font-medium">What you can do?</h5>
          <div className="flex flex-col items-center justify-center gap-4 pt-4 md:flex-row">
            <Link variant="outline" to="/products">
              Shop our products
            </Link>
            <span>Or</span>
            <Link variant="underline" to="/">
              Take me to the home page
            </Link>
          </div>
        </div>
      </div>
      <FeaturedProducts />
    </Section>
  );
}

function FeaturedProducts() {
  const { load, data } = useFetcher<FeaturedProductsData>();
  const api = usePrefixPathWithLocale("/api/featured-products");

  // Load featured products for the not-found boundary.
  useEffect(() => {
    load(api);
    // oxlint-disable-next-line react/exhaustive-deps -- loader call follows the API path for this boundary
  }, [api]);

  if (!data) {
    return null;
  }

  const { featuredProducts } = data;

  return (
    <div className="space-y-8 pt-20">
      <h5>Featured products</h5>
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
}
