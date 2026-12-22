import { expect, test } from "@playwright/test";
import {
  getFilterNames,
  hasOnlyDefaultVariant,
  isDefaultVariant,
  isOptionIn,
  isOptionInSetting,
  isSameOption,
  OPTIONS_AS_BUTTON,
  OPTIONS_AS_SWATCH,
} from "../../app/utils/product";

/**
 * Shopify translates option names, values and variant titles per market, so
 * option detection can't rely on the English names. On a German storefront the
 * placeholder option reads `Titel: Default Title` and the color option `Farbe`.
 */

test("the placeholder option is found when one side is translated", () => {
  for (const [name, value] of [
    ["Title", "Default Title"],
    ["Titel", "Default Title"],
    [" title ", " DEFAULT TITLE "],
  ]) {
    expect(
      hasOnlyDefaultVariant([{ name, optionValues: [{ name: value }] }]),
    ).toBe(true);
  }
  expect(
    hasOnlyDefaultVariant(
      [{ name: "Titel", optionValues: [{ name: "Standardtitel" }] }],
      "Default Title",
    ),
  ).toBe(true);
  for (const [name, value] of [
    ["Title", "Default Title"],
    ["Titel", "Default Title"],
    [" title ", "DEFAULT TITLE"],
  ]) {
    expect(isDefaultVariant([{ name, value }], value)).toBe(true);
  }
  // Name and value translated, variant title still the English placeholder.
  expect(
    isDefaultVariant(
      [{ name: "Titel", value: "Standardtitel" }],
      "Default Title",
    ),
  ).toBe(true);
});

test("a real option with a single value still renders", () => {
  for (const [name, value] of [
    ["Size", "One size"],
    ["Color", "Black"],
    ["Farbe", "Schwarz"],
  ]) {
    expect(
      hasOnlyDefaultVariant([{ name, optionValues: [{ name: value }] }]),
    ).toBe(false);
    expect(isDefaultVariant([{ name, value }], value)).toBe(false);
  }
  expect(
    hasOnlyDefaultVariant([
      { name: "Title", optionValues: [{ name: "A" }, { name: "B" }] },
    ]),
  ).toBe(false);
  // A real option named Title.
  expect(
    hasOnlyDefaultVariant(
      [{ name: "Title", optionValues: [{ name: "Hardcover" }] }],
      "Hardcover",
    ),
  ).toBe(false);
  expect(
    isDefaultVariant([{ name: "Title", value: "Paperback" }], "Paperback"),
  ).toBe(false);
  expect(
    isDefaultVariant(
      [
        { name: "Color", value: "Black" },
        { name: "Size", value: "M" },
      ],
      "Black / M",
    ),
  ).toBe(false);
});

test("color and size options are found under their translated names", () => {
  for (const name of [
    "Color",
    "colour",
    "Farbe",
    "Couleur",
    "Colore",
    "颜色",
  ]) {
    expect(isOptionIn(OPTIONS_AS_SWATCH, name)).toBe(true);
  }
  for (const name of ["Size", "Größe", "Taille", "Talla", "サイズ"]) {
    expect(isOptionIn(OPTIONS_AS_BUTTON, name)).toBe(true);
  }
  expect(isOptionIn(OPTIONS_AS_SWATCH, "Material")).toBe(false);
});

test("the product card's option setting finds the translated option", () => {
  expect(isSameOption("Farbe", "Color")).toBe(true);
  expect(isSameOption("Taille", "Size")).toBe(true);
  expect(isSameOption("Material", "material")).toBe(true);
  expect(isSameOption("Farbe", "Size")).toBe(false);
  expect(isSameOption("Material", "Color")).toBe(false);
});

test("a filter setting names translated filter labels", () => {
  const setting = "Size, More filters";
  expect(isOptionInSetting(setting, "Size")).toBe(true);
  expect(isOptionInSetting(setting, "尺寸")).toBe(true);
  expect(isOptionInSetting(setting, " size ")).toBe(true);
  expect(isOptionInSetting(setting, "More filters")).toBe(true);
  expect(isOptionInSetting(setting, "颜色")).toBe(false);
  expect(isOptionInSetting(setting, "Siz")).toBe(false);
  expect(isOptionInSetting("", "Size")).toBe(false);
});

test("a filter goes by its untranslated option name, then its label", () => {
  const size = {
    label: "Kích thước",
    values: [{ input: '{"variantOption":{"name":"size","value":"S"}}' }],
  };
  const tags = { label: "More filters", values: [{ input: '{"tag":"new"}' }] };
  expect(getFilterNames(size)).toEqual(["size", "Kích thước"]);
  expect(getFilterNames(tags)).toEqual(["More filters"]);
  expect(getFilterNames({ label: "Price", values: [] })).toEqual(["Price"]);
});
