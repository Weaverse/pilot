import { useTranslation } from "@weaverse/hydrogen/react-router";
import { Link } from "~/components/link";
import type { CustomerDetailsFragment } from "~/routes/account/layout";

export function AccountDetails({
  customer,
}: {
  customer: CustomerDetailsFragment;
}) {
  const { t } = useTranslation();
  const { firstName, lastName, emailAddress, phoneNumber } = customer;
  const fullName = `${firstName || ""} ${lastName || ""}`.trim();
  return (
    <div className="space-y-4">
      <h2 className="text-base font-bold">{t("account.details.title")}</h2>
      <div className="border-line-subtle space-y-4 rounded-xl border p-5">
        <div className="space-y-1">
          <div className="text-body-subtle">{t("account.details.name")}</div>
          <div>{fullName || t("account.na")}</div>
        </div>

        <div className="space-y-1">
          <div className="text-body-subtle">{t("account.details.phone")}</div>
          <div>{phoneNumber?.phoneNumber ?? t("account.na")}</div>
        </div>

        <div className="space-y-1">
          <div className="text-body-subtle">{t("account.details.email")}</div>
          <div>{emailAddress?.emailAddress ?? t("account.na")}</div>
        </div>

        <div>
          <Link
            prefetch="intent"
            variant="underline"
            className="text-body-subtle after:bg-body-subtle"
            to="/account/edit"
          >
            {t("account.details.editLink")}
          </Link>
        </div>
      </div>
    </div>
  );
}
