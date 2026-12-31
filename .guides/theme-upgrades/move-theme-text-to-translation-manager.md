# Move theme text to the Translation Manager

Pilot no longer reads store text from the old theme settings listed below. It reads this text only from the Translation Manager. See [Weaverse/pilot#296](https://github.com/Weaverse/pilot/issues/296) for the reasons.

## Who needs this

Follow this guide if both are true:

- Your project used Pilot before v2026.9.7, or you changed "Quick shop button text" in the theme settings on any version.
- You are merging a Pilot version without `app/utils/legacy-theme-text.ts` into your storefront.

New projects that never changed "Quick shop button text", and storefronts that don't merge this change, have nothing to do.

## What happens if you skip it

Text that exists only in the old settings stops showing, and Pilot's default text shows instead. Check these three first, because their defaults are demo values:

| Text | Pilot's default |
|---|---|
| Footer email | `contact@my-store.com` |
| Footer address | `301 Front St W, Toronto, ON M5V 2T6, Canada` |
| Footer copyright | `© 2024 Weaverse. All rights reserved.` |

## Steps

Publish your text **before** you deploy the new code, so shoppers never see the demo values.

1. Open your live storefront and copy the text you want to keep. The table below lists every string to check.
2. Open your project in Weaverse Studio:
   - **Storefront on v2026.9.7 or later:** use your current storefront. Published text already wins over the old settings there, so nothing changes for shoppers.
   - **Older storefront:** connect Studio to a preview of the new version, because the old code doesn't have these translation keys.
3. In the Translation Manager, find each key under the theme content and enter your text in your default language.
4. Publish.
5. Check the footer, announcement bar, product badges and quick shop button on a preview of the new version, in each language you sell in. Then deploy.

Text you change in the default language also shows in every language that has no published translation of its own, in place of Pilot's built-in translation. Text that still matches Pilot's English default doesn't: each language keeps its built-in translation. So:

- Leave a key alone if Pilot's default is fine.
- If you change a label such as "Sold out", translate it for your other languages too.
- To hide a text, publish it empty.

## Old settings and their translation keys

| Old theme setting | Translation key |
|---|---|
| `storeEmail` | `footer.storeEmail` |
| `storeAddress` | `footer.storeAddress` |
| `copyright` | `footer.copyright` |
| `bio` | `footer.bio` |
| `addressTitle` | `footer.addressTitle` |
| `newsletterTitle` | `footer.newsletterTitle` |
| `newsletterDescription` | `footer.newsletterDescription` |
| `newsletterPlaceholder` | `footer.newsletterPlaceholder` |
| `newsletterButtonText` | `footer.newsletterButtonText` |
| `topbarText` | `announcement.topbarText` |
| `bestSellerBadgeText` | `badge.bestSeller` |
| `newBadgeText` | `badge.new` |
| `bundleBadgeText` | `badge.bundle` |
| `soldOutBadgeText` | `badge.soldOut` |
| `saleBadgeText` | `badge.sale` (keep the `[percentage]` or `[amount]` placeholder) |
| `pcardQuickShopButtonText` | `product.quickShop` |

## If you customized the code

Replace `useLegacyThemeText()` in your own components with `useTranslation()`:

```diff
- import { useLegacyThemeText } from "~/hooks/use-legacy-theme-text";
+ import { useTranslation } from "@weaverse/hydrogen/react-router";

- const themeText = useLegacyThemeText();
- const email = themeText("footer.storeEmail");
+ const { t } = useTranslation();
+ const email = t("footer.storeEmail");
```
