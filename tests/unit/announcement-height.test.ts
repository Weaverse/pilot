import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { hasVisibleAnnouncement } from "../../app/components/layout/scrolling-announcement";

test("blank announcement markup reserves no height", () => {
  // Rich text can be a non-empty string that paints nothing. It must not
  // reserve a strip above the header.
  expect(hasVisibleAnnouncement("<p></p>")).toBe(false);
  expect(hasVisibleAnnouncement("<p>  </p>")).toBe(false);
  expect(hasVisibleAnnouncement("")).toBe(false);
  expect(hasVisibleAnnouncement(null)).toBe(false);
  expect(hasVisibleAnnouncement(undefined)).toBe(false);
  expect(hasVisibleAnnouncement("<p>Winter sale</p>")).toBe(true);
});

test("the root reserves height for the copy the announcement bar renders", async () => {
  // A structural guard: the root and `ScrollingAnnouncement` must read the same
  // key and share one visibility check, or the header jumps on hydration.
  const [root, bar] = await Promise.all(
    ["root.tsx", "components/layout/scrolling-announcement.tsx"].map(
      async (path) =>
        (
          await readFile(new URL(`../../app/${path}`, import.meta.url), "utf8")
        ).replace(/\s+/g, " "),
    ),
  );

  expect(root).toContain(
    "hasVisibleAnnouncement(topbarText) ? topbarHeight : 0",
  );
  for (const source of [root, bar]) {
    expect(source).toContain(
      'const topbarText = t("announcement.topbarText");',
    );
  }
});
