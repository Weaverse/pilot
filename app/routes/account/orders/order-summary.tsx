import { useTranslation } from "@weaverse/hydrogen/react-router";
import { Icon } from "~/components/icon";
import { Money } from "~/components/money";
import type { OrderFragment, OrderLineItemFullFragment } from "./order-query";

export function OrderSummary({
  order,
  lineItems,
}: {
  order: OrderFragment;
  lineItems: OrderLineItemFullFragment[];
}) {
  const { t } = useTranslation();
  let totalDiscount = 0;
  for (const lineItem of lineItems) {
    totalDiscount += lineItem.discountAllocations.reduce(
      (acc, curr) => acc + Number.parseFloat(curr.allocatedAmount.amount),
      0,
    );
  }
  return (
    <dl className="ml-auto space-y-4">
      <div className="flex justify-between gap-4">
        <dt className="font-bold">{t("account.order.subtotal")}</dt>
        <dd>
          <Money data={order.subtotal} />
        </dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt>{t("account.order.tax")}</dt>
        <dd>
          <Money data={order.totalTax} />
        </dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt>{t("account.order.shipping")}</dt>
        <dd>
          <Money data={order.totalShipping} />
        </dd>
      </div>
      <hr className="border-line-subtle border-t pb-2" />
      <div className="flex justify-between gap-4">
        <dt className="font-bold">{t("account.order.total")}</dt>
        <dd className="text-xl">
          <Money data={order.totalPrice} />
        </dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="flex items-center gap-2">
          <Icon name="tag" className="h-4 w-4" />
          <span className="text-sm leading-none font-bold uppercase">
            {t("account.order.totalSavings")}
          </span>
        </dt>
        <dd>
          <Money
            data={{
              amount: totalDiscount.toString(),
              currencyCode: order.totalPrice?.currencyCode,
            }}
          />
        </dd>
      </div>
    </dl>
  );
}
