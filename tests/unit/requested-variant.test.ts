import { expect, test } from "@playwright/test";
import { selectRequestedVariant } from "../../app/.server/requested-variant";

/**
 * The variant a product link opens. Shopify only matches a complete set of
 * options and otherwise answers with the first available variant, which is
 * what `load` below does.
 */

type Variant = { color: string; size: string; inStock?: boolean };

const VEST: Variant[] = [
  { color: "Slate", size: "XS" },
  { color: "Slate", size: "S" },
  { color: "Black", size: "XS", inStock: false },
  { color: "Black", size: "S" },
  { color: "Bone", size: "XS", inStock: false },
];

function toVariant({ color, size, inStock = true }: Variant) {
  return {
    title: `${color} / ${size}`,
    availableForSale: inStock,
    selectedOptions: [
      { name: "Color", value: color },
      { name: "Size", value: size },
    ],
  };
}

type Selected = { name: string; value: string }[];

/** Opens `query` on a product with `variants`, recording extra requests. */
async function open(
  query: string,
  variants = VEST,
  pageSize = 250,
  { fail = false, deleted = "" } = {},
) {
  const all = variants.map(toVariant);
  const requests: string[] = [];

  function load(selected: Selected) {
    const match = all.find((variant) =>
      variant.selectedOptions.every(({ name, value }) =>
        selected.some(
          (option) =>
            option.name.toLowerCase() === name.toLowerCase() &&
            option.value.toLowerCase() === value.toLowerCase(),
        ),
      ),
    );
    return {
      handle: "vest",
      options: [
        { name: "Color", optionValues: [{ name: "Slate" }, { name: "Black" }] },
        { name: "Size", optionValues: [{ name: "XS" }, { name: "S" }] },
      ],
      selectedOrFirstAvailableVariant:
        match ?? all.find((variant) => variant.availableForSale) ?? all[0],
    };
  }

  async function graphql(
    document: string,
    options: {
      variables: { selectedOptions?: Selected; after?: string | null };
    },
  ) {
    const { selectedOptions, after } = options.variables;
    if (!document.includes("query variantOptions")) {
      requests.push("product");
      if (deleted) {
        all.splice(
          all.findIndex(({ title }) => title === deleted),
          1,
        );
      }
      return { data: { product: load(selectedOptions ?? []) } };
    }
    requests.push("variants");
    if (fail) {
      return { errors: [{ message: "Throttled" }] };
    }
    const start = Number(after ?? 0);
    const end = start + pageSize;
    return {
      data: {
        product: {
          variants: {
            nodes: all.slice(start, end),
            pageInfo: { hasNextPage: end < all.length, endCursor: String(end) },
          },
        },
      },
    };
  }

  const selectedOptions = [...new URLSearchParams(query)].map(
    ([name, value]) => ({ name, value }),
  );
  const { product, isRequestedVariantMissing } = await selectRequestedVariant({
    storefront: { graphql },
    product: load(selectedOptions),
    selectedOptions,
  } as unknown as Parameters<typeof selectRequestedVariant>[0]);
  return {
    shown: product.selectedOrFirstAvailableVariant?.title,
    missing: isRequestedVariantMissing,
    requests,
  };
}

test("a link with some of the options opens an in-stock variant that has them", async () => {
  expect(await open("Color=Black")).toEqual({
    shown: "Black / S",
    missing: false,
    requests: ["variants", "product"],
  });
  expect((await open("color=black")).shown).toBe("Black / S");
});

test("a link whose options are all sold out still opens one of them", async () => {
  expect(await open("Color=Bone")).toMatchObject({
    shown: "Bone / XS",
    missing: false,
  });
});

test("a combination that doesn't exist opens the closest variant and says so", async () => {
  expect(await open("Color=Black&Size=5XL")).toMatchObject({
    shown: "Black / S",
    missing: true,
  });
  // Both values exist, but not together: an in-stock match wins.
  expect(await open("Color=Bone&Size=S")).toMatchObject({
    shown: "Slate / S",
    missing: true,
  });
});

test("a value the product doesn't have keeps the default variant and says so", async () => {
  expect(await open("Color=Purple")).toEqual({
    shown: "Slate / XS",
    missing: true,
    requests: ["variants"],
  });
});

test("links that already work cost no extra request", async () => {
  for (const [query, shown] of [
    ["", "Slate / XS"],
    ["ref=campaign&utm_source=mail", "Slate / XS"],
    ["Color=Black&Size=S", "Black / S"],
    ["Color=Black&Size=XS", "Black / XS"], // Sold out.
    ["Color=Slate", "Slate / XS"],
    // Left by a pick on a link that wrote the option in lower case.
    ["color=black&Color=Slate&Size=XS", "Slate / XS"],
  ]) {
    expect(await open(query)).toEqual({ shown, missing: false, requests: [] });
  }
});

test("variants past the first page are found", async () => {
  expect(await open("Color=Black", VEST, 2)).toEqual({
    shown: "Black / S",
    missing: false,
    requests: ["variants", "variants", "variants", "product"],
  });
});

test("a variant deleted since the list was cached still gets the notice", async () => {
  expect(
    await open(
      "Color=Black",
      [
        { color: "Slate", size: "XS" },
        { color: "Black", size: "S" },
      ],
      250,
      { deleted: "Black / S" },
    ),
  ).toMatchObject({ shown: "Slate / XS", missing: true });
});

test("the page still opens when the variants can't be loaded", async () => {
  const { error } = console;
  console.error = () => {};
  try {
    expect(await open("Color=Black", VEST, 250, { fail: true })).toEqual({
      shown: "Slate / XS",
      missing: true,
      requests: ["variants"],
    });
  } finally {
    console.error = error;
  }
});
