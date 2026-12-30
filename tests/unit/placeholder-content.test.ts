import { expect, test } from "@playwright/test";
import {
  createSchema,
  IMAGES_PLACEHOLDERS,
} from "@weaverse/hydrogen/react-router";
import { imageOrPlaceholder } from "../../app/utils/placeholder";
import {
  type RegisteredComponent as RenderedComponent,
  registry,
  renderComponent,
} from "../support/render-section";

type Schema = ReturnType<typeof createSchema>;
type RegisteredComponent = {
  schema: Schema;
  loader?: (args: unknown) => Promise<unknown>;
};

const components = registry.components as unknown as RegisteredComponent[];

const PLACEHOLDER_URLS = new Set<string>(Object.values(IMAGES_PLACEHOLDERS));

/** The SDK has no placeholder video, so these sections keep a demo one. */
const DEMO_VIDEO = /youtu\.?be|\.mp4(\?|$)/;

function collectStrings(value: unknown): string[] {
  if (typeof value === "string") {
    return [value];
  }
  return value && typeof value === "object"
    ? Object.values(value).flatMap(collectStrings)
    : [];
}

for (const { schema } of components) {
  test(`${schema.type} starts with placeholder images only`, () => {
    const defaults = (schema.settings ?? []).flatMap(({ inputs }) =>
      inputs.map((input) =>
        "defaultValue" in input ? input.defaultValue : null,
      ),
    );
    const others = collectStrings([defaults, schema.presets])
      .filter((text) =>
        /cdn\.shopify\.com|\.(png|jpe?g|webp|avif|gif|svg)\b/i.test(text),
      )
      .filter((text) => !PLACEHOLDER_URLS.has(text) && !DEMO_VIDEO.test(text));

    expect(others).toEqual([]);
  });
}

for (const type of ["featured-products", "tabbed-products--tab"]) {
  const component = components.find(({ schema }) => schema.type === type);

  for (const data of [
    { selectionMethod: "manual" },
    { selectionMethod: "manual", products: [] },
    { selectionMethod: "collection" },
  ]) {
    test(`${type} loads no store products for ${JSON.stringify(data)}`, async () => {
      const weaverse = {
        storefront: {
          graphql: () => {
            throw new Error("asked the store for products");
          },
        },
      };

      expect(await component?.loader?.({ data, weaverse })).toEqual({
        products: { nodes: [] },
        isPlaceholder: true,
      });
    });
  }
}

test("a selected image is kept, an unselected one becomes the placeholder", () => {
  const image = { id: "1", url: "https://cdn.test/a.png", altText: "A" };
  expect(imageOrPlaceholder(image as never)).toBe(image);
  expect(imageOrPlaceholder("https://cdn.test/b.png").url).toBe(
    "https://cdn.test/b.png",
  );
  for (const empty of [undefined, null, "", {} as never]) {
    expect(imageOrPlaceholder(empty).url).toBe(IMAGES_PLACEHOLDERS.image);
  }
});

// A shopper must never see a product, a price or a person that doesn't exist.
for (const { type, text, loaderData } of [
  {
    type: "tabbed-products--tab",
    text: "Product title",
    loaderData: { products: { nodes: [] }, isPlaceholder: true },
  },
  { type: "featured-product-hero", text: "Product title" },
  { type: "shoppable-video--item", text: "Product title" },
  { type: "our-team-members", text: "Member name" },
]) {
  test(`${type} shows its placeholder in Studio, not to shoppers`, async () => {
    const component = registry.components.find(
      ({ schema }) => schema.type === type,
    ) as RenderedComponent;
    const render = (isDesignMode: boolean) =>
      renderComponent(component, {}, { isDesignMode, loaderData });

    expect(await render(true)).toContain(text);
    expect(await render(false)).not.toContain(text);
  });
}

test("a tab with nothing selected is left out of the storefront", async () => {
  const tab = registry.components.find(
    ({ schema }) => schema.type === "tabbed-products--tab",
  ) as RenderedComponent;
  const html = await renderComponent(
    tab,
    { label: "New in" },
    {
      isDesignMode: false,
      loaderData: { products: { nodes: [] }, isPlaceholder: true },
    },
  );

  expect(html).toContain("tabbed-products");
  expect(html).not.toContain("New in");
});
