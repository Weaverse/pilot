import { expect, test } from "@playwright/test";
import { elementAttributes } from "../../app/utils/element-attributes";
import {
  ITEM_ID,
  LEAK,
  registry,
  renderComponent,
} from "../support/render-section";

/**
 * Studio finds an element by the attributes Weaverse passes to its component.
 * A component that drops them still renders in the storefront, but can't be
 * selected, outlined or reordered in Studio. One that spreads everything it
 * gets writes the merchant's settings into the HTML.
 *
 * Every registered component is rendered here by the real Weaverse runtime,
 * inside a parent that accepts it, with its own default settings.
 */

const ANCHOR = "size-guide";

/** The opening tags in `html` that carry the tested item's Studio ID. */
function studioTags(html: string) {
  return [...html.matchAll(/<[a-z][^>]*>/g)]
    .map(([tag]) => tag)
    .filter((tag) => tag.includes(`data-wv-id="${ITEM_ID}"`));
}

for (const component of registry.components) {
  const { type } = component.schema;

  test(`${type} puts only Studio's attributes on its root element`, async () => {
    const html = await renderComponent(component, { elementId: ANCHOR });
    const tags = studioTags(html);

    expect(tags, html.slice(0, 2000)).toHaveLength(1);
    expect(tags[0]).toContain(`data-wv-type="${type}"`);
    expect(tags[0]).toContain(`id="${ANCHOR}"`);
    expect(html).not.toContain(LEAK);
  });
}

test("only Studio's attributes, anchors and ARIA are forwarded", () => {
  const ref = { current: null };
  expect(
    elementAttributes({
      ref,
      id: "own",
      elementId: "",
      "data-wv-id": "1",
      "data-wv-type": "heading",
      "aria-label": "Title",
      "aria-hidden": false,
      "aria-describedby": "",
      className: "x",
      loaderData: {},
      children: [],
      onClick: () => {},
      width: "full",
    }),
  ).toEqual({
    ref,
    id: "own",
    "data-wv-id": "1",
    "data-wv-type": "heading",
    "aria-label": "Title",
    "aria-hidden": false,
  });
  expect(elementAttributes({ id: "own", elementId: "faq" })).toEqual({
    id: "faq",
  });
});
