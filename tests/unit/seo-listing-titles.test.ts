import { expect, test } from "@playwright/test";
import type { MetaDescriptor } from "react-router";
import { seoPayload } from "../../app/.server/seo";
import { getSeoMeta } from "../../app/utils/seo-meta";

const ROOT = { title: "Acme", siteName: "Acme" };
const URL = "https://shop.test/collections/boots";

type Collection = Parameters<typeof seoPayload.collection>[0]["collection"];
type Blog = Parameters<typeof seoPayload.blog>[0]["blog"];

/** The tab title, `og:title` and `twitter:title` of a page. */
function titles(tags: MetaDescriptor[]) {
  return tags.flatMap((tag) => {
    if ("title" in tag) return [tag.title];
    const key =
      ("name" in tag && tag.name) || ("property" in tag && tag.property);
    return key === "og:title" || key === "twitter:title"
      ? ["content" in tag && tag.content]
      : [];
  });
}

function collectionTitles(pageTitle: string | null) {
  const collection = {
    id: "1",
    handle: "boots",
    title: "Boots",
    seo: { title: pageTitle, description: null },
    products: { nodes: [] },
  } as unknown as Collection;
  return titles(
    getSeoMeta(ROOT, seoPayload.collection({ collection, url: URL })),
  );
}

function blogTitles(pageTitle: string | null) {
  const blog = { title: "Journal", seo: { title: pageTitle } } as Blog;
  return titles(getSeoMeta(ROOT, seoPayload.blog({ blog, url: URL })));
}

for (const empty of [null, ""]) {
  test(`a listing whose page title is ${JSON.stringify(empty)} uses its own name`, () => {
    expect(collectionTitles(empty)).toEqual(
      Array(3).fill("Boots | Collection"),
    );
    expect(blogTitles(empty)).toEqual(Array(3).fill("Journal | Blog"));
  });
}

test("a listing with a page title in Shopify keeps it", () => {
  expect(collectionTitles("Leather boots")).toEqual(
    Array(3).fill("Leather boots | Collection"),
  );
  expect(blogTitles("Trail stories")).toEqual(
    Array(3).fill("Trail stories | Blog"),
  );
});
