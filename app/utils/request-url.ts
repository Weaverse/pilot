const SINGLE_FETCH_DATA_SUFFIX = ".data";
const SINGLE_FETCH_ROOT_SEGMENT = "_root.data";
const SINGLE_FETCH_TRAILING_SLASH_SEGMENT = "_.data";

/**
 * The document path behind a React Router single-fetch request, and whether
 * the request was one (a client-side navigation).
 *
 * `/collections/all.data` → `/collections/all`, `/_root.data` → `/`, and
 * `/collections/_.data` → `/collections/` (a trailing-slash URL).
 */
export function parseSingleFetchPathname(pathname: string) {
  if (!pathname.endsWith(SINGLE_FETCH_DATA_SUFFIX)) {
    return { pathname, isSoftNavigation: false };
  }
  if (pathname.endsWith(`/${SINGLE_FETCH_TRAILING_SLASH_SEGMENT}`)) {
    return {
      pathname: pathname.slice(0, -SINGLE_FETCH_TRAILING_SLASH_SEGMENT.length),
      isSoftNavigation: true,
    };
  }
  if (pathname.endsWith(`/${SINGLE_FETCH_ROOT_SEGMENT}`)) {
    const prefix = pathname.slice(0, -SINGLE_FETCH_ROOT_SEGMENT.length);
    return { pathname: prefix || "/", isSoftNavigation: true };
  }
  return {
    pathname: pathname.slice(0, -SINGLE_FETCH_DATA_SUFFIX.length),
    isSoftNavigation: true,
  };
}

/**
 * The page URL a request is for, without React Router's single-fetch details.
 *
 * `future.v8_passThroughRequests` (the only behavior in React Router 8) hands
 * loaders, actions and middleware the raw request. On a client-side navigation
 * its URL is `/products/hat.data?_routes=…`, so a redirect, canonical link or
 * market built from `request.url` leaks `.data` into the address bar or picks
 * the wrong market. Read page URLs through this instead.
 */
export function getRequestUrl(request: Request): URL {
  const url = new URL(request.url);
  url.pathname = parseSingleFetchPathname(url.pathname).pathname;
  url.searchParams.delete("_routes");
  const index = url.searchParams.getAll("index").filter(Boolean);
  url.searchParams.delete("index");
  for (const value of index) url.searchParams.append("index", value);
  return url;
}
