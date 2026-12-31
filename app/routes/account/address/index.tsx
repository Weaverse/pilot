import * as Checkbox from "@radix-ui/react-checkbox";
import * as Dialog from "@radix-ui/react-dialog";
import { flattenConnection } from "@shopify/hydrogen";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import type { ActionFunction } from "react-router";
import {
  data,
  Form,
  redirect,
  useActionData,
  useNavigation,
  useOutletContext,
  useParams,
} from "react-router";
import invariant from "tiny-invariant";
import { Button } from "~/components/button";
import { Icon } from "~/components/icon";
import Link from "~/components/link";
import type { AccountOutletContext } from "~/routes/account/edit";
import { localizedPathForRequest } from "~/utils/locale";
import {
  addressErrorMessage,
  CREATE_ADDRESS_MUTATION,
  DELETE_ADDRESS_MUTATION,
  parseAddressForm,
  UPDATE_ADDRESS_MUTATION,
} from "./address-mutation-queries";

export const handle = {
  renderInModal: true,
};

export const action: ActionFunction = async ({ request, context }) => {
  const { customerAccount } = context;
  const formData = await request.formData();

  // Double-check current user is logged in.
  // Will throw a logout redirect if not.
  if (!(await customerAccount.isLoggedIn())) {
    throw await customerAccount.logout();
  }

  const addressId = formData.get("addressId");
  invariant(typeof addressId === "string", "You must provide an address id.");

  if (request.method === "DELETE") {
    try {
      const { data: deleteData, errors } = await customerAccount.graphql(
        DELETE_ADDRESS_MUTATION,
        { variables: { addressId } },
      );

      invariant(!errors?.length, errors?.[0]?.message);
      invariant(
        !deleteData?.customerAddressDelete?.userErrors?.length,
        deleteData?.customerAddressDelete?.userErrors?.[0]?.message,
      );

      return redirect(localizedPathForRequest(request, "/account"));
    } catch (error: unknown) {
      return data(
        { formError: error instanceof Error ? error.message : "Unknown error" },
        {
          status: 400,
        },
      );
    }
  }

  const defaultAddress = formData.has("defaultAddress")
    ? String(formData.get("defaultAddress")) === "on"
    : false;

  try {
    const address = parseAddressForm(formData);

    if (addressId === "add") {
      const { data: createData, errors } = await customerAccount.graphql(
        CREATE_ADDRESS_MUTATION,
        { variables: { address, defaultAddress } },
      );

      invariant(!errors?.length, errors && addressErrorMessage(errors));
      invariant(
        !createData?.customerAddressCreate?.userErrors?.length,
        createData?.customerAddressCreate?.userErrors?.[0]?.message,
      );
      invariant(
        createData?.customerAddressCreate?.customerAddress?.id,
        "Expected customer address to be created",
      );
    } else {
      const { data: updateData, errors } = await customerAccount.graphql(
        UPDATE_ADDRESS_MUTATION,
        { variables: { address, addressId, defaultAddress } },
      );

      invariant(!errors?.length, errors && addressErrorMessage(errors));
      invariant(
        !updateData?.customerAddressUpdate?.userErrors?.length,
        updateData?.customerAddressUpdate?.userErrors?.[0]?.message,
      );
    }

    return redirect(localizedPathForRequest(request, "/account"));
  } catch (error: unknown) {
    return data(
      { formError: error instanceof Error ? error.message : "Unknown error" },
      {
        status: 400,
      },
    );
  }
};

export default function AccountEditAddressForm() {
  const { t } = useTranslation();
  const { id: addressId } = useParams();
  const isNewAddress = addressId === "add";
  const actionData = useActionData<{ formError?: string }>();
  const { state } = useNavigation();
  const { customer } = useOutletContext<AccountOutletContext>();
  const addresses = flattenConnection(customer.addresses);
  const defaultAddress = customer.defaultAddress;
  /**
   * When a refresh happens (or a user visits this link directly), the URL
   * is actually stale because it contains a special token. This means the data
   * loaded by the parent and passed to the outlet contains a newer, fresher token,
   * and we don't find a match. We update the `find` logic to just perform a match
   * on the first (permanent) part of the ID.
   */
  const normalizedAddress = decodeURIComponent(addressId ?? "").split("?")[0];
  const address = addresses.find((ad) => ad.id?.startsWith(normalizedAddress));

  return (
    <div className="space-y-2">
      <div className="py-2.5 text-xl">
        {t(
          isNewAddress
            ? "account.addressForm.titleAdd"
            : "account.addressForm.titleEdit",
        )}
      </div>
      <Form method="post" className="space-y-3">
        <input
          type="hidden"
          name="addressId"
          value={address?.id ?? addressId}
        />
        {actionData?.formError && (
          <div className="flex items-center justify-center bg-red-100 p-3 text-red-900">
            {actionData.formError}
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="firstName" className="mb-1 block">
              {t("account.edit.firstName")}
            </label>
            <input
              className="border-line w-full appearance-none border p-3 focus:outline-hidden"
              id="firstName"
              name="firstName"
              required
              type="text"
              autoComplete="given-name"
              placeholder={t("account.edit.firstName")}
              aria-label={t("account.edit.firstName")}
              defaultValue={address?.firstName ?? ""}
            />
          </div>
          <div>
            <label htmlFor="lastName" className="mb-1 block">
              {t("account.edit.lastName")}
            </label>
            <input
              className="border-line w-full appearance-none border p-3 focus:outline-hidden"
              id="lastName"
              name="lastName"
              required
              type="text"
              autoComplete="family-name"
              placeholder={t("account.edit.lastName")}
              aria-label={t("account.edit.lastName")}
              defaultValue={address?.lastName ?? ""}
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="company" className="mb-1 block">
              {t("account.addressForm.company")}
            </label>
            <input
              className="border-line w-full appearance-none border p-3 focus:outline-hidden"
              id="company"
              name="company"
              type="text"
              autoComplete="organization"
              placeholder={t("account.addressForm.company")}
              aria-label={t("account.addressForm.company")}
              defaultValue={address?.company ?? ""}
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="address1" className="mb-1 block">
              {t("account.addressForm.address1")}
            </label>
            <input
              className="border-line w-full appearance-none border p-3 focus:outline-hidden"
              id="address1"
              name="address1"
              type="text"
              autoComplete="address-line1"
              placeholder={t("account.addressForm.address1Required")}
              required
              aria-label={t("account.addressForm.address1")}
              defaultValue={address?.address1 ?? ""}
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="address2" className="mb-1 block">
              {t("account.addressForm.address2")}
            </label>
            <input
              className="border-line w-full appearance-none border p-3 focus:outline-hidden"
              id="address2"
              name="address2"
              type="text"
              autoComplete="address-line2"
              placeholder={t("account.addressForm.address2")}
              aria-label={t("account.addressForm.address2")}
              defaultValue={address?.address2 ?? ""}
            />
          </div>
          <div>
            <label htmlFor="city" className="mb-1 block">
              {t("account.addressForm.city")}
            </label>
            <input
              className="border-line w-full appearance-none border p-3 focus:outline-hidden"
              id="city"
              name="city"
              type="text"
              required
              autoComplete="address-level2"
              placeholder={t("account.addressForm.city")}
              aria-label={t("account.addressForm.city")}
              defaultValue={address?.city ?? ""}
            />
          </div>
          <div>
            <label htmlFor="zoneCode" className="mb-1 block">
              {t("account.addressForm.state")}
            </label>
            <input
              className="border-line w-full appearance-none border p-3 focus:outline-hidden"
              id="zoneCode"
              name="zoneCode"
              type="text"
              autoComplete="address-level1"
              placeholder={t("account.addressForm.statePlaceholder")}
              required
              aria-label={t("account.addressForm.state")}
              defaultValue={address?.zoneCode ?? ""}
            />
          </div>
          <div>
            <label htmlFor="zip" className="mb-1 block">
              {t("account.addressForm.zip")}
            </label>
            <input
              className="border-line w-full appearance-none border p-3 focus:outline-hidden"
              id="zip"
              name="zip"
              type="text"
              autoComplete="postal-code"
              placeholder={t("account.addressForm.zip")}
              required
              aria-label={t("account.addressForm.zip")}
              defaultValue={address?.zip ?? ""}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="countryCode">
              {t("account.addressForm.country")}
            </label>
            <input
              className="border-line w-full appearance-none border p-3 focus:outline-hidden"
              id="countryCode"
              name="countryCode"
              type="text"
              autoComplete="country"
              placeholder={t("account.addressForm.countryPlaceholder")}
              required
              maxLength={2}
              pattern="[A-Za-z]{2}"
              title={t("account.addressForm.countryHint")}
              aria-label={t("account.addressForm.countryPlaceholder")}
              defaultValue={address?.countryCode ?? ""}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="phone">{t("account.addressForm.phone")}</label>
            <input
              className="border-line w-full appearance-none border p-3 focus:outline-hidden"
              id="phone"
              name="phoneNumber"
              type="tel"
              autoComplete="tel"
              placeholder={t("account.addressForm.phone")}
              aria-label={t("account.addressForm.phone")}
              defaultValue={address?.phoneNumber ?? ""}
            />
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Checkbox.Root
            name="defaultAddress"
            id="defaultAddress"
            defaultChecked={defaultAddress?.id === address?.id}
            className={clsx(
              "h-5 w-5 shrink-0 rounded-sm",
              "border-line border focus-visible:outline-hidden",
              "disabled:cursor-not-allowed disabled:opacity-50",
            )}
          >
            <Checkbox.Indicator className="flex items-center justify-center text-current">
              <Icon name="check" className="h-4 w-4" />
            </Checkbox.Indicator>
          </Checkbox.Root>
          <label htmlFor="defaultAddress">
            {t("account.addressForm.setDefault")}
          </label>
        </div>
        <div className="flex items-center justify-end gap-6">
          <Dialog.Close asChild>
            <Link
              to="/account/address"
              className="underline-offset-4 hover:underline"
            >
              {t("account.edit.cancel")}
            </Link>
          </Dialog.Close>
          <Button
            className="mb-2"
            type="submit"
            variant="primary"
            disabled={state !== "idle"}
          >
            {t(
              state === "submitting"
                ? "account.edit.saving"
                : "account.edit.save",
            )}
          </Button>
        </div>
      </Form>
    </div>
  );
}
