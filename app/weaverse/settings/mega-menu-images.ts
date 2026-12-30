import type { InspectorGroup } from "@weaverse/hydrogen/react-router";
import {
  MEGA_MENU_IMAGE_SLOTS,
  megaMenuImageInputs,
} from "~/utils/mega-menu-images";

/**
 * Images for mega menu tiles: menu items with no submenu, one level below a
 * top-level item. Without one, a tile shows its collection's or product's own
 * image. Read with `buildMegaMenuImageMap`.
 */
export const megaMenuImagesSettings = {
  group: "Mega menu images",
  inputs: Array.from({ length: MEGA_MENU_IMAGE_SLOTS }, (_, index) => {
    const slot = index + 1;
    const names = megaMenuImageInputs(slot);
    return [
      { type: "heading" as const, label: `Image ${slot}` },
      { type: "image" as const, name: names.image, label: "Image" },
      {
        type: "text" as const,
        name: names.url,
        label: "Menu item URL",
        placeholder: "/collections/dresses",
        helpText:
          "The link of a menu item directly under a top-level one, with no submenu. Paste it from any market: it matches in all of them, unless the store translates its handles. Then add one image per translated link.",
      },
      {
        type: "text" as const,
        name: names.path,
        label: "Menu path (optional)",
        placeholder: "Women / Dresses",
        helpText:
          "Matches by menu titles when no URL matches. Titles are translated, so this only works in the language you type.",
      },
    ];
  }).flat(),
} satisfies InspectorGroup;
