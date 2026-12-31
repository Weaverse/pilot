import { flattenConnection } from "@shopify/hydrogen";
import type { FulfillmentStatus } from "@shopify/hydrogen/customer-account-api-types";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { redirect, useLoaderData } from "react-router";
import { Icon } from "~/components/icon";
import { Link } from "~/components/link";
import { Section } from "~/components/section";
import { ORDER_STATUS_KEYS } from "~/routes/account/dashboard/orders-history";
import { localizedPathForRequest } from "~/utils/locale";
import { OrderLineItem } from "./order-line-item";
import { CUSTOMER_ORDER_QUERY, type OrderFragment } from "./order-query";
import { OrderSummary } from "./order-summary";
import { getRequestUrl } from "~/utils/request-url";

export const meta: MetaFunction<typeof loader> = ({ loaderData }) => {
  return [{ title: `Order ${loaderData?.order?.name}` }];
};

export async function loader({ request, context, params }: LoaderFunctionArgs) {
  if (!params.id) {
    return redirect(localizedPathForRequest(request, "/account"));
  }

  const queryParams = getRequestUrl(request).searchParams;
  const orderToken = queryParams.get("key");

  try {
    const orderId = orderToken
      ? `gid://shopify/Order/${params.id}?key=${orderToken}`
      : `gid://shopify/Order/${params.id}`;

    const { data, errors } = await context.customerAccount.graphql(
      CUSTOMER_ORDER_QUERY,
      { variables: { orderId } },
    );

    if (errors?.length || !data?.order?.lineItems) {
      throw new Error("Order not found");
    }

    const order: OrderFragment = data.order;
    const lineItems = flattenConnection(order.lineItems);
    const discountApplications = flattenConnection(order.discountApplications);
    const firstDiscount = discountApplications[0]?.value;
    const discountValue =
      firstDiscount?.__typename === "MoneyV2" && firstDiscount;
    const discountPercentage =
      firstDiscount?.__typename === "PricingPercentageValue" &&
      firstDiscount?.percentage;
    const fulfillments = flattenConnection(order.fulfillments);
    const fulfillmentStatus =
      fulfillments.length > 0
        ? fulfillments[0].status
        : ("OPEN" as FulfillmentStatus);

    return {
      order,
      lineItems,
      discountValue,
      discountPercentage,
      fulfillmentStatus,
    };
  } catch (error) {
    // The login redirect for a signed-out shopper must not become a 404.
    if (error instanceof Response) throw error;
    throw new Response(error instanceof Error ? error.message : undefined, {
      status: 404,
    });
  }
}

export default function OrderDetails() {
  const { t } = useTranslation();
  const { order, lineItems, fulfillmentStatus } =
    useLoaderData<typeof loader>();

  let totalDiscount = 0;
  for (const lineItem of lineItems) {
    totalDiscount += lineItem.discountAllocations.reduce(
      (acc, curr) => acc + Number.parseFloat(curr.allocatedAmount.amount),
      0,
    );
  }

  return (
    <Section width="fixed" verticalPadding="medium">
      <div className="w-full lg:py-6">
        <div className="mb-8 flex flex-col gap-4">
          <h1 className="h4 font-medium">{t("account.order.title")}</h1>
          <Link
            to="/account"
            className="text-body-subtle after:bg-body-subtle w-fit items-center gap-2"
            variant="underline"
          >
            <Icon name="arrow-left" className="h-4 w-4" />
            <span>{t("account.order.back")}</span>
          </Link>
        </div>
        <div>
          <p className="">
            {t("account.orders.orderNo")} {order.name}
          </p>
          <p className="mt-2">
            {t("account.order.placedOn", {
              date: new Date(order.processedAt).toDateString(),
            })}
          </p>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3">
            <div className="col-span-2 space-y-6 md:pr-14">
              {lineItems.map((lineItem) => (
                <OrderLineItem key={lineItem.id} lineItem={lineItem} />
              ))}
              <hr className="border-line-subtle border-t" />
              <OrderSummary order={order} lineItems={lineItems} />
            </div>
            <div className="mt-4 shrink-0 pt-10 md:m-0 md:border-none md:pt-0">
              <h3 className="text-base font-bold">
                {t("account.order.shippingAddress")}
              </h3>
              {order?.shippingAddress ? (
                <ul className="mt-3">
                  <li>{order.shippingAddress.name}</li>
                  {order?.shippingAddress?.formatted
                    ? order.shippingAddress.formatted.map((line: string) => (
                        <li key={line} className="text-body-subtle">
                          {line}
                        </li>
                      ))
                    : null}
                </ul>
              ) : (
                <p className="mt-3">{t("account.order.noShippingAddress")}</p>
              )}
              <h3 className="mt-6 text-base font-bold">
                {t("account.order.status")}
              </h3>
              {fulfillmentStatus && (
                <div
                  className={clsx(
                    "mt-3 inline-block w-auto px-2.5 py-1 text-sm",
                    "bg-body-subtle text-body-inverse rounded",
                  )}
                >
                  {t(ORDER_STATUS_KEYS[fulfillmentStatus] || fulfillmentStatus)}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
