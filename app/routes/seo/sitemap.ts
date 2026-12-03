import type { LoaderFunctionArgs } from "react-router";
import { getSitemapIndex } from "~/.server/sitemap";
import { getRequestUrl } from "~/utils/request-url";

export async function loader({
  request,
  context: { storefront },
}: LoaderFunctionArgs) {
  const response = await getSitemapIndex({
    storefront,
    request,
  });

  // Add Weaverse custom pages sitemap to the index
  const sitemapXml = await response.text();
  const url = getRequestUrl(request);
  const weaverseSitemapUrl = `${url.protocol}//${url.host}/sitemap-weaverse.xml`;

  // Insert Weaverse sitemap before closing sitemapindex tag
  const modifiedXml = sitemapXml.replace(
    "</sitemapindex>",
    `  <sitemap>\n    <loc>${weaverseSitemapUrl}</loc>\n  </sitemap>\n</sitemapindex>`,
  );

  return new Response(modifiedXml, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": `max-age=${60 * 60 * 24}`,
    },
  });
}
