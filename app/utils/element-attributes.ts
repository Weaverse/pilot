import type { AriaAttributes, Ref } from "react";

export type ElementAttributes = AriaAttributes & {
  // oxlint-disable-next-line typescript/no-explicit-any -- any element's ref
  ref?: Ref<any>;
  id?: string;
  "data-wv-id"?: string;
  "data-wv-type"?: string;
};

/**
 * The props a registered component puts on its root element.
 *
 * Weaverse passes a component one bag of props: what Studio needs to find the
 * element, and every setting the merchant authored. Spreading all of it leaks
 * settings into the HTML and logs React warnings; spreading none of it renders
 * fine and leaves an element that can't be selected, outlined or reordered in
 * Studio. So every component in `app/weaverse/components.ts` spreads this onto
 * its outermost element (`Section` does it for the sections built on it), and
 * `tests/unit/studio-attributes.test.ts` checks them all.
 *
 * An authored `elementId` wins over `id`, so a merchant's anchor links work.
 */
export function elementAttributes(props: object): ElementAttributes {
  const attributes: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props)) {
    const isForwarded =
      key === "data-wv-id" ||
      key === "data-wv-type" ||
      key === "id" ||
      key.startsWith("aria-");
    if (key === "ref" ? value : isForwarded && isAttributeValue(value)) {
      attributes[key] = value;
    }
  }
  if (
    "elementId" in props &&
    props.elementId &&
    isAttributeValue(props.elementId)
  ) {
    attributes.id = props.elementId;
  }
  return attributes;
}

function isAttributeValue(value: unknown) {
  return typeof value === "string"
    ? value !== ""
    : typeof value === "number" || typeof value === "boolean";
}

/**
 * The same for a component that Weaverse renders and that the theme's own code
 * renders too (`Section`, `Link`): there, the caller's attributes and event
 * handlers all belong on the element.
 */
export function rootAttributes<T extends object>(
  props: T,
): T | ElementAttributes {
  return "data-wv-id" in props ? elementAttributes(props) : props;
}
