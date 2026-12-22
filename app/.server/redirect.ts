import { redirect } from "react-router";
import { getRequestUrl } from "~/utils/request-url";

/**
 * Redirects to the current language's handle when the URL has another one.
 * Pass the resources in the order their handles end the path, last one first
 * (an article, then its blog).
 */
export function redirectIfHandleIsLocalized(
  request: Request,
  ...localizedResources: Array<{
    handle: string;
    data: { handle: string } & unknown;
  }>
) {
  const url = getRequestUrl(request);
  const segments = url.pathname.split("/");
  let index = url.pathname.replace(/\/+$/, "").split("/").length - 1;

  for (const { handle, data } of localizedResources) {
    if (handle !== data.handle) {
      segments[index] = encodeURIComponent(data.handle);
    }
    index--;
  }

  const pathname = segments.join("/");
  if (pathname !== url.pathname) {
    url.pathname = pathname;
    throw redirect(url.toString());
  }
}
