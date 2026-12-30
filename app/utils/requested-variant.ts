import type { SelectedOption } from "@shopify/hydrogen";

/** What matching a link's options against a product's variants needs. */
export type VariantCandidate = {
  availableForSale: boolean;
  selectedOptions: SelectedOption[];
};

function isSame(a: string, b: string) {
  return a.toLowerCase() === b.toLowerCase();
}

/**
 * The options a product link asks for: only params named after one of the
 * product's own options, so `?ref=` and other params don't count. Shopify
 * matches names and values case-insensitively, and so does this. After a pick
 * on `?color=black` the URL also holds `Color=Slate`: the exact name wins.
 */
export function getRequestedOptions(
  selectedOptions: readonly SelectedOption[],
  optionNames: readonly string[],
): SelectedOption[] {
  return optionNames.flatMap((name) => {
    const requested =
      selectedOptions.find((option) => option.name === name) ??
      selectedOptions.find((option) => isSame(option.name, name));
    return requested ? [{ name, value: requested.value }] : [];
  });
}

function hasOption(variant: VariantCandidate, { name, value }: SelectedOption) {
  return variant.selectedOptions.some(
    (option) => isSame(option.name, name) && isSame(option.value, value),
  );
}

/** Whether a variant has every option the link asks for. */
export function hasRequestedOptions(
  variant: VariantCandidate,
  requested: readonly SelectedOption[],
) {
  return requested.every((option) => hasOption(variant, option));
}

/**
 * The variant closest to what a link asks for: the one with the most requested
 * options, then one in stock, then the one matching the product's earlier
 * options (a color before a size), then the product's own variant order.
 * `null` when no variant has any requested option.
 */
export function findClosestVariant<T extends VariantCandidate>(
  variants: readonly T[],
  requested: readonly SelectedOption[],
): T | null {
  let closest: { variant: T; rank: number[] } | null = null;
  for (const variant of variants) {
    const matches = requested.map((option) => hasOption(variant, option));
    const count = matches.filter(Boolean).length;
    if (count === 0) continue;
    const rank = [
      count,
      Number(variant.availableForSale),
      ...matches.map(Number),
    ];
    if (!closest || isHigher(rank, closest.rank)) {
      closest = { variant, rank };
    }
  }
  return closest?.variant ?? null;
}

function isHigher(rank: number[], other: number[]) {
  const index = rank.findIndex((value, i) => value !== other[i]);
  return index !== -1 && rank[index] > other[index];
}
