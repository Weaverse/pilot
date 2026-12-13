/*
 * How product options render, by option name. Add a name to a list to change
 * how that option renders; options in no list render as underlined links.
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

/** Shopify's placeholder variant title, before any translation. */
export function isDefaultVariantTitle(title: string | null | undefined) {
  return normalizeName(title) === "default title";
}

/**
 * Whether an option is the one Shopify adds to a product without options:
 * `Title: Default Title`. Shopify translates its name, its value and the
 * variant title per market (`Titel: Default Title` on a German storefront),
 * so any one of them still reading the English placeholder is enough.
 */
function isDefaultTitleOption(
  name: string,
  value: string,
  variantTitle?: string | null,
) {
  return (
    normalizeName(name) === "title" ||
    isDefaultVariantTitle(value) ||
    isDefaultVariantTitle(variantTitle)
  );
}

/**
 * Whether a product has only Shopify's placeholder variant. A real option with
 * a single value (`Size: One size`) still counts as an option.
 */
export function hasOnlyDefaultVariant(
  productOptions: { name: string; optionValues: { name: string }[] }[] = [],
) {
  if (productOptions.length !== 1) {
    return false;
  }
  const [option] = productOptions;
  return (
    option.optionValues.length === 1 &&
    isDefaultTitleOption(option.name, option.optionValues[0].name)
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
  const [{ name, value }] = selectedOptions;
  return isDefaultTitleOption(name, value, title);
}
