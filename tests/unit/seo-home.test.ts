import { expect, test } from "@playwright/test";
import type { MetaDescriptor } from "react-router";
import { seoPayload } from "../../app/.server/seo";
import { getSeoMeta } from "../../app/utils/seo-meta";

const URL = "https://shop.test/";

function homeMeta(description: string | null) {
  const shop = { name: "Acme", description };
  return getSeoMeta(
    seoPayload.root({ shop, url: URL }),
    seoPayload.home({ shop }),
  );
}

function descriptions(tags: MetaDescriptor[]) {
  return tags
    .filter((tag) => {
      const key =
        ("name" in tag && tag.name) || ("property" in tag && tag.property);
      return String(key).endsWith("description");
    })
    .map((tag) => ("content" in tag ? tag.content : undefined));
}

test("the homepage uses the store name and description", () => {
  const tags = homeMeta("Handmade boots");

  expect(tags).toContainEqual({ title: "Home | Acme" });
  expect(descriptions(tags)).toEqual([
    "Handmade boots",
    "Handmade boots",
    "Handmade boots",
  ]);
});

test("a store without a description gets no description tag", () => {
  expect(descriptions(homeMeta(""))).toEqual([]);
  expect(descriptions(homeMeta(null))).toEqual([]);
});
