import { expect, test } from "@playwright/test";
import type { MetaDescriptor } from "react-router";
import { getWeaverseSeoMeta } from "@weaverse/hydrogen/react-router";
import { getSeoMeta } from "../../app/utils/seo-meta";
import { withWeaverseSeo } from "../../app/utils/seo";

const ROOT = {
  title: "Shop",
  siteName: "Shop",
  type: "website" as const,
  media: {
    type: "image" as const,
    url: "https://cdn.test/cover.png",
    width: 1200,
    height: 675,
    altText: "Shop",
  },
};

function content(tags: MetaDescriptor[], property: string) {
  return tags
    .filter((tag) => "property" in tag && tag.property === property)
    .map((tag) => ("content" in tag ? tag.content : undefined));
}

test("a page without its own image shares the shop image", () => {
  const tags = getSeoMeta(ROOT, {
    title: "Bags",
    media: { type: "image", url: undefined },
  });

  expect(content(tags, "og:image")).toEqual(["https://cdn.test/cover.png"]);
  expect(content(tags, "og:image:width")).toEqual([1200]);
  expect(content(tags, "og:image:alt")).toEqual(["Shop"]);
  expect(content(tags, "og:site_name")).toEqual(["Shop"]);
  expect(content(tags, "og:type")).toEqual(["website"]);
  expect(content(tags, "twitter:card")).toEqual(["summary_large_image"]);
  expect(content(tags, "twitter:image")).toEqual([
    "https://cdn.test/cover.png",
  ]);
});

test("a product page shares its own image as og:type product", () => {
  const tags = getSeoMeta(ROOT, {
    title: "Hat",
    type: "product",
    media: { url: "https://cdn.test/hat.png", altText: "Hat" },
  });

  expect(content(tags, "og:type")).toEqual(["product"]);
  expect(content(tags, "og:image")).toEqual(["https://cdn.test/hat.png"]);
  expect(content(tags, "twitter:image")).toEqual(["https://cdn.test/hat.png"]);
});

test("a Weaverse share image drops the route image's details", () => {
  const tags = withWeaverseSeo(
    getSeoMeta(ROOT),
    getWeaverseSeoMeta({
      page: { seo: { openGraph: { image: "https://cdn.test/studio.png" } } },
    } as never),
  );

  expect(content(tags, "og:image")).toEqual(["https://cdn.test/studio.png"]);
  expect(content(tags, "og:image:width")).toEqual([]);
  expect(content(tags, "og:image:alt")).toEqual([]);
  expect(content(tags, "twitter:image")).toEqual([]);
});
