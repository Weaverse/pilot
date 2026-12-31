import ar from "~/i18n/ar.json" with { type: "json" };
import de from "~/i18n/de.json" with { type: "json" };
import es from "~/i18n/es.json" with { type: "json" };
import fr from "~/i18n/fr.json" with { type: "json" };
import hi from "~/i18n/hi.json" with { type: "json" };
import it from "~/i18n/it.json" with { type: "json" };
import ja from "~/i18n/ja.json" with { type: "json" };
import zh from "~/i18n/zh.json" with { type: "json" };
import zhTw from "~/i18n/zh-tw.json" with { type: "json" };
import { bundleLocaleFor, type Locale } from "~/utils/locale";

type Translations = Record<string, unknown>;

/**
 * Theme-shipped translations, keyed by the market's Shopify language code
 * lowercased.
 *
 * English is deliberately absent: `en.json` is already sent as
 * `themeSchema.i18n.staticContent`, which the SDK reads whenever a key has no
 * override. Bundling it again would duplicate the whole file in the payload of
 * every English market (`en-US`, `en-GB`, `en-IN`, `en-AE`).
 */
const BUNDLED: Record<string, Translations> = {
  ar,
  de,
  es,
  fr,
  hi,
  it,
  ja,
  zh,
  // Traditional script for `zh-HK` and `zh-TW`; `zh` is Simplified.
  "zh-tw": zhTw,
};

/**
 * Merges `overrides` onto `base`, recursing into nested groups.
 *
 * A shallow merge would be wrong: the SDK reads translations per dot-path, so
 * replacing a whole group (`{ cart: { title } }`) would drop every sibling key
 * in that group back to the English source.
 *
 * `__proto__` is skipped because assigning it on a plain object mutates the
 * prototype chain rather than adding a key.
 */
function deepMerge(base: Translations, overrides: Translations): Translations {
  const merged: Translations = { ...base };
  for (const [key, value] of Object.entries(overrides)) {
    if (key === "__proto__") {
      continue;
    }
    const existing = merged[key];
    merged[key] =
      value && typeof value === "object" && !Array.isArray(value)
        ? deepMerge(
            existing && typeof existing === "object" && !Array.isArray(existing)
              ? (existing as Translations)
              : {},
            value as Translations,
          )
        : value;
  }
  return merged;
}

/**
 * The theme's own copy for the active market: `en.json` with that market's
 * bundle layered on top.
 *
 * This is `staticContent`, not `merchantOverrides`. The SDK resolves a key as
 * `override ?? staticValue`, so theme-shipped copy passed as an override would
 * replace the text the merchant published.
 *
 * English is the source language, so a market with no bundle keeps `source`
 * unchanged; a partial bundle falls back to English key by key.
 */
export function resolveThemeContent(
  locale: Locale,
  source: Translations | undefined,
): Translations | undefined {
  // Keyed by the market's bundle locale, never the provider enum: `ZH_CN` is
  // not a bundle name, and `zh-TW` needs Traditional rather than Simplified.
  const bundled = BUNDLED[bundleLocaleFor(locale)];
  if (!bundled) {
    return source;
  }
  return source ? deepMerge(source, bundled) : bundled;
}

/**
 * `overrides` without the strings that are still the theme's English source.
 *
 * Studio fills every language with the project's default-language text, and it
 * imports all of `en.json` as that text the first time the Translation Manager
 * opens. Those strings would hide the theme's own translation of every key the
 * merchant never touched. Text the merchant did change differs from the source,
 * so it stays, an empty string included.
 */
function withoutSourceText(
  overrides: Translations,
  source: Translations,
): Translations {
  const published: Translations = {};
  for (const [key, value] of Object.entries(overrides)) {
    if (key === "__proto__") {
      continue;
    }
    const sourceValue = source[key];
    if (isGroup(value) && isGroup(sourceValue)) {
      published[key] = withoutSourceText(value, sourceValue);
    } else if (value !== sourceValue) {
      published[key] = value;
    }
  }
  return published;
}

function isGroup(value: unknown): value is Translations {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/**
 * The `weaverseTheme` payload the root loader sends to the client.
 *
 * The SDK splits this into `TranslationProvider`'s two inputs and resolves a
 * key as `override ?? staticValue`, so the split decides provenance:
 * `staticContent` is theme-owned copy for the active market, `merchantOverrides`
 * is only what the merchant published. Collapsing the two makes bundled demo
 * text look merchant-published.
 *
 * In a market with a bundle, an override that repeats the English source is not
 * the merchant's text either: see {@link withoutSourceText}.
 */
export function localizedThemePayload<
  T extends {
    staticContent?: Translations;
    merchantOverrides?: Translations;
  },
>(theme: T, locale: Locale): T {
  const { staticContent, merchantOverrides } = theme;
  const hasBundle = Boolean(BUNDLED[bundleLocaleFor(locale)]);
  return {
    ...theme,
    staticContent: resolveThemeContent(locale, staticContent),
    merchantOverrides:
      hasBundle && staticContent && merchantOverrides
        ? withoutSourceText(merchantOverrides, staticContent)
        : merchantOverrides,
  };
}
