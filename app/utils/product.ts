import type { ProductFilter } from "@shopify/hydrogen/storefront-api-types";

/*
 * How product options render, by option name. Add a name to a list to change
 * how that option renders; options in no list render as swatches when Shopify has
 * swatch data for them, else as underlined links.
 * - OPTIONS_AS_SWATCH: color swatches (round buttons with an image or color)
 * - OPTIONS_AS_BUTTON: rectangular buttons
 * - OPTIONS_AS_IMAGE: image thumbnails
 * - OPTIONS_AS_DROPDOWN: a dropdown select menu
 *
 * Shopify translates option names per market (`Color` is `Farbe` on a German
 * storefront), so each list holds the name in every language Pilot's markets
 * use (`SUPPORTED_LOCALES`). Names match without regard to case or surrounding
 * spaces. Add the names your own translations use.
 */
export const OPTIONS_AS_SWATCH: string[] = [
  "Color",
  "Colors",
  "Colour",
  "Colours",
  "Farbe", // de
  "Couleur", // fr
  "Colore", // it
  "カラー", // ja
  "色", // ja, zh
  "颜色", // zh-CN
  "顏色", // zh-TW
  "اللون", // ar
  "रंग", // hi
];
export const OPTIONS_AS_BUTTON: string[] = [
  "Size",
  "Größe", // de
  "Taille", // fr
  "Talla", // es
  "Taglia", // it
  "サイズ", // ja
  "尺码", // zh-CN
  "尺寸", // zh
  "المقاس", // ar
  "الحجم", // ar
  "साइज़", // hi
  "आकार", // hi
];
export const OPTIONS_AS_IMAGE: string[] = [];
export const OPTIONS_AS_DROPDOWN: string[] = [];

function normalizeName(name: string | null | undefined) {
  return name?.trim().toLowerCase() ?? "";
}

/** Whether `optionName` is one of `names`, ignoring case and surrounding spaces. */
export function isOptionIn(names: string[], optionName: string) {
  const normalized = normalizeName(optionName);
  return names.some((name) => normalizeName(name) === normalized);
}

/**
 * Whether two option names mean the same option: equal, or both in the
 * swatch or the button list (a `Color` setting finds the `Farbe` option).
 */
export function isSameOption(a: string, b: string) {
  return (
    normalizeName(a) === normalizeName(b) ||
    (isOptionIn(OPTIONS_AS_SWATCH, a) && isOptionIn(OPTIONS_AS_SWATCH, b)) ||
    (isOptionIn(OPTIONS_AS_BUTTON, a) && isOptionIn(OPTIONS_AS_BUTTON, b))
  );
}

/**
 * Whether a comma-separated list of option names from a section setting
 * (`"Size, More filters"`) names `optionName`, also under a translated name
 * (a `Size` entry matches the `尺寸` filter).
 */
export function isOptionInSetting(setting: string, optionName: string) {
  return setting
    .split(",")
    .some((name) => name.trim() && isSameOption(name, optionName));
}

/**
 * The names a collection filter goes by: its option name from the values'
 * `input` (`size`, the same in every language) and its translated label
 * (`Kích thước`). Filters that aren't options (`More filters`) only have a label.
 */
export function getFilterNames(filter: {
  label: string;
  values: Array<{ input: unknown }>;
}): string[] {
  const input = filter.values[0]?.input;
  const optionName = input
    ? (JSON.parse(input as string) as ProductFilter).variantOption?.name
    : undefined;
  return optionName ? [optionName, filter.label] : [filter.label];
}

/** Shopify's placeholder variant title, before any translation. */
export function isDefaultVariantTitle(title: string | null | undefined) {
  return normalizeName(title) === "default title";
}

/**
 * Whether an option value or a variant title is Shopify's placeholder. Shopify
 * translates the option name, its value and the variant title per market
 * (`Titel: Default Title` on a German storefront), so the name is no evidence:
 * a real option can be called `Title` (`Title: Paperback`). The value or the
 * variant title has to read `Default Title`; either one is enough.
 */
function isPlaceholder(value?: string | null, variantTitle?: string | null) {
  return isDefaultVariantTitle(value) || isDefaultVariantTitle(variantTitle);
}

/**
 * Whether a product has only the variant Shopify adds to a product without
 * options: one option with the one value `Default Title`. `variantTitle` is the
 * title of that variant (`selectedOrFirstAvailableVariant.title`), used when the
 * value is translated. A real option with a single value (`Size: One size`)
 * still counts as an option.
 */
export function hasOnlyDefaultVariant(
  productOptions: { name: string; optionValues: { name: string }[] }[] = [],
  variantTitle?: string | null,
) {
  if (productOptions.length !== 1) {
    return false;
  }
  const [{ optionValues }] = productOptions;
  return (
    optionValues.length === 1 &&
    isPlaceholder(optionValues[0].name, variantTitle)
  );
}

/** Whether a variant is the placeholder variant of a product without options. */
export function isDefaultVariant(
  selectedOptions: { name: string; value: string }[] | null | undefined,
  title?: string | null,
) {
  if (selectedOptions?.length !== 1) {
    return isDefaultVariantTitle(title);
  }
  return isPlaceholder(selectedOptions[0].value, title);
}
