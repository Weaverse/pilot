import { expect, test } from "@playwright/test";
import { localizedThemePayload } from "../../app/.server/translations";
import staticContent from "../../app/i18n/en.json" with { type: "json" };
import { resolveLocale } from "../../app/utils/locale";

/**
 * The payload `app/.server/root.ts` puts on `weaverseTheme`, which the SDK
 * splits into `staticContent` and `merchantOverrides` for `TranslationProvider`.
 *
 * `merchantOverrides` must carry only what the merchant published, because it
 * outranks the theme's own copy.
 */
type ThemePayload = {
  staticContent: Record<string, unknown>;
  merchantOverrides: Record<string, unknown> | undefined;
};

function themePayload(
  pathname: string,
  published: Record<string, unknown>,
): ThemePayload {
  const locale = resolveLocale(pathname);

  // The exact payload `app/.server/root.ts` sends, so the split between theme
  // copy and merchant provenance is the production one.
  return localizedThemePayload(
    { staticContent, merchantOverrides: published },
    locale,
  ) as ThemePayload;
}

/** What the shopper actually sees for `key`. */
function rendered(key: string, payload: ThemePayload): string {
  const fromOverrides = key
    .split(".")
    .reduce<unknown>(
      (node, part) => (node as Record<string, unknown>)?.[part],
      payload.merchantOverrides,
    );
  if (typeof fromOverrides === "string") {
    return fromOverrides;
  }

  return key
    .split(".")
    .reduce<unknown>(
      (node, part) => (node as Record<string, unknown>)?.[part],
      payload.staticContent,
    ) as string;
}

test("a published translation outranks the bundled copy", () => {
  const payload = themePayload("/de-de/products/hoodie", {
    footer: { storeEmail: "hallo@example.test" },
  });

  expect(rendered("footer.storeEmail", payload)).toBe("hallo@example.test");
});

test("an explicitly published empty value is authoritative", () => {
  // A merchant who cleared the string in the manager wants it gone. Requiring a
  // non-empty override would bring the demo copy back.
  const payload = themePayload("/de-de/products/hoodie", {
    footer: { storeEmail: "" },
  });

  expect(rendered("footer.storeEmail", payload)).toBe("");
});

test("a fresh install still gets the market's translated copy", () => {
  // Nothing published: the theme's own German bundle applies.
  const payload = themePayload("/de-de/products/hoodie", {});

  expect(rendered("footer.newsletterTitle", payload)).toBe(
    "BLEIBEN SIE IN KONTAKT",
  );
});

test("bundled copy is never mistaken for merchant provenance", () => {
  // The direct statement of the defect: a market with a theme bundle and no
  // published overrides has published nothing at all.
  const payload = themePayload("/de-de/products/hoodie", {});

  expect(payload.merchantOverrides ?? {}).toEqual({});
});

test("the English that Studio fills in doesn't hide the bundled translation", () => {
  // The Translation Manager imports all of `en.json` as the project's default
  // text, and Studio sends the defaults for every language.
  const payload = themePayload("/de-de/products/hoodie", {
    ...staticContent,
    footer: { ...staticContent.footer, storeEmail: "hello@example.test" },
  });

  expect(rendered("cart.title", payload)).toBe("Warenkorb");
  expect(rendered("collection.sortOptions.newest", payload)).toBe("Neueste");
  // The merchant's own text still wins, whatever language it is in.
  expect(rendered("footer.storeEmail", payload)).toBe("hello@example.test");
});

test("an English market gets the published text as Studio sent it", () => {
  const published = { cart: { title: "Cart" }, footer: { storeEmail: "" } };

  expect(themePayload("/products/hoodie", published).merchantOverrides).toBe(
    published,
  );
});
