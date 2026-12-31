import { useTranslation } from "@weaverse/hydrogen/react-router";
import { Icon } from "~/components/icon";
import { Image } from "~/components/image";
import { Money } from "~/components/money";
import type { OrderLineItemFullFragment } from "./order-query";

export function OrderLineItem({
  lineItem,
}: {
  lineItem: OrderLineItemFullFragment;
}) {
  const { t } = useTranslation();
  let hasDiscount = false;
  if (lineItem.currentTotalPrice?.amount !== lineItem.totalPrice?.amount) {
    hasDiscount = true;
  }
  return (
    <div className="flex gap-4" key={lineItem.id}>
      {lineItem?.image && (
        <div className="h-auto w-30 shrink-0">
          <Image data={lineItem.image} width={500} height={500} />
        </div>
      )}
      <dl className="flex flex-col">
        <dt className="sr-only">{t("account.order.product")}</dt>
        <dd className="truncate">
          <div className="">{lineItem.title}</div>
          <div className="text-body-subtle text-sm">
            {lineItem.variantTitle}
          </div>
        </dd>
        <dt className="sr-only">{t("product.quantity")}</dt>
        <dd className="mt-1 grow truncate">x{lineItem.quantity}</dd>
        <dt className="sr-only">{t("cart.summary.discount")}</dt>
        <dd className="flex flex-wrap gap-2 truncate">
          {lineItem.discountAllocations.map((discount, index) => {
            const discountApp = discount.discountApplication as any;
            const discountTitle = discountApp?.title || discountApp?.code;
            return (
              <div
                key={index}
                className="border-line-subtle text-body-subtle flex w-fit items-center gap-1 rounded border px-1.5 py-1 text-sm"
              >
                <Icon name="tag" className="h-4 w-4" />
                <span>{discountTitle}</span>
                <div className="inline-flex">
                  (<span>-</span>
                  <Money data={discount.allocatedAmount} />)
                </div>
              </div>
            );
          })}
        </dd>
        <dt className="sr-only">{t("account.order.price")}</dt>
        <dd className="mt-2 flex gap-2 truncate">
          {hasDiscount && (
            <span className="text-body-subtle line-through">
              <Money data={lineItem.totalPrice} />
            </span>
          )}
          <Money data={lineItem.currentTotalPrice} />
        </dd>
      </dl>
    </div>
  );
}
