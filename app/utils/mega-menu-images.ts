import type { WeaverseImage } from "@weaverse/hydrogen/react-router";
import type { SingleMenuItem } from "~/types/menu";
import { delocalizePath } from "~/utils/locale";

/** How many tiles the "Mega menu images" theme settings can cover. */
export const MEGA_MENU_IMAGE_SLOTS = 12;

/** The names of one slot's theme settings. */
export function megaMenuImageInputs(slot: number) {
  return {
    url: `megaMenuImageUrl_${slot}`,
    path: `megaMenuImagePath_${slot}`,
    image: `megaMenuImage_${slot}`,
  } as const;
}

type MegaMenuImage = Pick<WeaverseImage, "url"> & Partial<WeaverseImage>;

export type MegaMenuImageMap = {
  byUrl: Map<string, MegaMenuImage>;
  byBreadcrumb: Map<string, MegaMenuImage>;
};

/** A language, or a language and region: `/de`, `/en-us`, `/zh-hant`. */
const LOCALE_FOLDER = /^\/[a-z]{2}(-[a-z]{2,4})?(?=\/|$)/;

/**
 * The part of a menu URL that is the same in every market: its path without
 * host, market prefix, query, hash and trailing slash, in lower case. An
 * absolute URL pasted from any market and the menu's own relative link both
 * give `/collections/dresses`.
 */
export function normalizeMenuUrl(url: string | null | undefined): string {
  const path = (url ?? "")
    .trim()
    .replace(/^([a-z][a-z\d+.-]*:)?\/\/[^/?#]*/i, "")
    .replace(/[?#].*$/, "")
    .toLowerCase();
  if (!path) {
    // `https://shop.example` is the homepage; an empty setting is nothing.
    return url?.trim() ? "/" : "";
  }
  const neutral = delocalizePath(path).replace(LOCALE_FOLDER, "");
  return neutral.replace(/\/+$/, "") || "/";
}

/** `Women / Dresses`, whatever its casing and the spaces around slashes. */
export function normalizeBreadcrumb(path: string | null | undefined): string {
  return (path ?? "")
    .split("/")
    .map((title) => title.trim().replace(/\s+/g, " ").toLowerCase())
    .filter(Boolean)
    .join(" / ");
}

function toImage(value: unknown): MegaMenuImage | null {
  const image = typeof value === "string" ? { url: value } : value;
  return image && typeof image === "object" && "url" in image && image.url
    ? (image as MegaMenuImage)
    : null;
}

/** Lookups for the images set in the theme settings. The first slot wins. */
export function buildMegaMenuImageMap(settings: object): MegaMenuImageMap {
  const values = settings as Record<string, unknown>;
  const byUrl: MegaMenuImageMap["byUrl"] = new Map();
  const byBreadcrumb: MegaMenuImageMap["byBreadcrumb"] = new Map();
  for (let slot = 1; slot <= MEGA_MENU_IMAGE_SLOTS; slot++) {
    const names = megaMenuImageInputs(slot);
    const image = toImage(values[names.image]);
    if (!image) continue;
    const url = normalizeMenuUrl(values[names.url] as string | undefined);
    if (url && !byUrl.has(url)) {
      byUrl.set(url, image);
    }
    const breadcrumb = normalizeBreadcrumb(
      values[names.path] as string | undefined,
    );
    if (breadcrumb && !byBreadcrumb.has(breadcrumb)) {
      byBreadcrumb.set(breadcrumb, image);
    }
  }
  return { byUrl, byBreadcrumb };
}

/**
 * The image set for a tile: by its URL, which is the same in every market,
 * then by its menu titles, which are translated. `undefined` when none is set.
 *
 * Both of the item's links are tried: Pilot's own (`/products`) and the one
 * Shopify's menu holds, which a merchant may paste (`/collections/all`).
 */
export function getMegaMenuImage(
  { byUrl, byBreadcrumb }: MegaMenuImageMap,
  item: Pick<SingleMenuItem, "to" | "title"> & { url?: string | null },
  parentTitles: string[],
): MegaMenuImage | undefined {
  return (
    byUrl.get(normalizeMenuUrl(item.to)) ??
    byUrl.get(normalizeMenuUrl(item.url)) ??
    byBreadcrumb.get(
      normalizeBreadcrumb([...parentTitles, item.title].join("/")),
    )
  );
}
