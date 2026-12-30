import { whenCartChangesSettle } from "~/components/cart/cart-store";
import { CART_BUYER_IDENTITY_PATH } from "~/utils/cart";
import type { Locale } from "~/utils/locale";

/**
 * Switches the storefront to `locale` with a full page load: the form posts
 * to Pilot's `/api/cart/buyer-identity`, which moves the cart (and so its
 * prices and checkout) to the new market and redirects to `redirectTo`.
 *
 * A page load, not a client-side navigation, because Hydrogen keeps one
 * locale per page load: `<ShopifyScripts>`, analytics, consent and other
 * scripts start once with the market of the document (see "Markets" in
 * AGENTS.md).
 *
 * The submit control is a plain button, never a `Popover.Close`: closing the
 * popover unmounts this form synchronously during the click, so the browser
 * drops the submission. The page load replaces the popover anyway.
 */
export function MarketForm({
  locale,
  redirectTo,
  className,
  children,
  label,
}: {
  locale: Locale;
  redirectTo: string;
  className?: string;
  children: React.ReactNode;
  label: string;
}) {
  // A cart change that runs at the same time could undo the market switch, or be
  // lost to it. `submit()` doesn't run this handler again.
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const cartChanges = whenCartChangesSettle();
    if (!cartChanges) return;
    event.preventDefault();
    const form = event.currentTarget;
    cartChanges.then(() => form.submit());
  }

  return (
    <form
      method="post"
      action={CART_BUYER_IDENTITY_PATH}
      onSubmit={handleSubmit}
    >
      <input type="hidden" name="redirectTo" value={redirectTo} />
      <input type="hidden" name="countryCode" value={locale.country} />
      <button
        type="submit"
        aria-label={label}
        lang={locale.hreflang}
        className={className}
      >
        {children}
      </button>
    </form>
  );
}
