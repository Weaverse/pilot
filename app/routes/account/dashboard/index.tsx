import { flattenConnection } from "@shopify/hydrogen";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import { Suspense } from "react";
import { Await, useLoaderData, useOutletContext } from "react-router";
import { Icon } from "~/components/icon";
import { ProductCard } from "~/components/product-card";
import { Section } from "~/components/section";
import { Swimlane } from "~/components/swimlane";
import { CUSTOMER_ACCOUNT_LOGOUT_PATH } from "~/utils/customer-account";
import type { loader as accountLoader } from "../layout";
import { AccountDetails } from "./account-details";
import { AddressBook } from "./address-book";
import { OrdersHistory } from "./orders-history";

export default function AccountDashboard() {
  const { t } = useTranslation();
  const loaderData = useLoaderData<typeof accountLoader>();
  const outletContext =
    useOutletContext<Awaited<ReturnType<typeof accountLoader>>["data"]>();

  let { customer, featuredProducts } = loaderData || {};
  if (!customer) {
    customer = outletContext?.customer;
    featuredProducts = outletContext?.featuredProducts;
  }

  if (!customer) {
    return null;
  }

  const orders = flattenConnection(customer.orders);
  const addresses = flattenConnection(customer.addresses);

  return (
    <Section
      width="fixed"
      verticalPadding="medium"
      containerClassName="space-y-10"
    >
      <div className="space-y-4">
        <h1 className="h4 font-medium">{t("account.myAccount")}</h1>
        {/* A plain <form>: the handler answers with a raw redirect (to
            Shopify's logout) that client-side routing cannot follow. */}
        <form method="post" action={CUSTOMER_ACCOUNT_LOGOUT_PATH}>
          <button
            type="submit"
            className="group text-body-subtle flex items-center gap-2"
          >
            <Icon name="sign-out" className="h-4 w-4" />
            <span className="underline-offset-4 group-hover:underline">
              {t("account.signOut")}
            </span>
          </button>
        </form>
      </div>
      {orders ? <OrdersHistory orders={orders} /> : null}
      <AccountDetails customer={customer} />
      <AddressBook addresses={addresses} customer={customer} />
      {!orders.length && (
        <Suspense>
          <Await
            resolve={featuredProducts}
            errorElement={t("search.problemLoadingProducts")}
          >
            {({ featuredProducts: products }) => (
              <div className="space-y-8 pt-20">
                <h5>{t("product.featuredProducts")}</h5>
                <Swimlane>
                  {products.nodes.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      className="w-80 snap-start"
                    />
                  ))}
                </Swimlane>
              </div>
            )}
          </Await>
        </Suspense>
      )}
    </Section>
  );
}
