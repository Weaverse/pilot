# Storefront and Studio fixes from the open issues

Issues: [#348](https://github.com/Weaverse/pilot/issues/348), [#331](https://github.com/Weaverse/pilot/issues/331), [#235](https://github.com/Weaverse/pilot/issues/235), [#225](https://github.com/Weaverse/pilot/issues/225), [#199](https://github.com/Weaverse/pilot/issues/199), [#162](https://github.com/Weaverse/pilot/issues/162)

## Outcome

Shoppers see the right page title, the right variant, and search results that tolerate typos. Merchants can select every section in Studio, start from placeholder content, and give mega menu tiles their own images.

## Scope & contract

- **Listing titles (#348).** The `<title>` of a collection or blog page is its SEO title, or its own title when no SEO title is set.
- **Links to missing combinations (#331).** A product URL whose options match no variant selects the closest one: most matching options, then in stock, then the options listed first. A notice names the variant shown and goes away once the shopper picks one. The notice never repeats text from the URL. Extra queries run only for such a URL.
- **Search (#235).** `/search` uses the Storefront API `search` query, so relevance, typo tolerance and the store's Search & Discovery settings apply. Result links carry Shopify's tracking parameters. Collections keep their title query, which `search` doesn't cover.
- **Root elements (#225).** Every registered component puts `elementAttributes(rest)` on its root element: `ref`, `data-wv-id`, `data-wv-type`, `id`, `aria-*`, and an authored `elementId`, which wins over `id`. `Section` and `Link` do it for the props Weaverse gives them and keep passing on everything the theme's own code gives them. Settings no longer reach the HTML.
- **Placeholder content (#199).** Images in presets and defaults come from `IMAGES_PLACEHOLDERS`. A section with no product, collection or image selected renders placeholders, not store data. Placeholder products and team members show in Studio only: a shopper must not see a product, a price or a person that doesn't exist. Placeholder images show everywhere.
- **Mega menu images (#162).** Eight theme settings slots pair an image with a menu item, by URL or by breadcrumb. A matching image overrides the item's own and turns a dropdown into a mega menu.

Non-goals: images in the mobile menu, a placeholder tile for menu items without an image, placeholder videos (the SDK has none), and optional background images, which stay unset.

## Acceptance

- A collection or blog without an SEO title has its own title in `<title>`.
- `/products/x?Color=Pink&Size=XXL` with no such variant shows the closest variant and the notice; a valid link shows no notice and sends no extra query.
- A misspelled search term finds products, and a result link carries `_pos`, `_sid` and `_ss`.
- Every registered component has Studio's attributes on exactly one root element, and an unknown setting never appears in the HTML.
- "Manual" or "From a collection" with nothing selected shows placeholder cards in Studio, no cards on the storefront, and asks the store for nothing.
- An image configured for a menu item shows on its tile in the desktop menu.

## Approach

- `app/.server/requested-variant.ts` picks the variant in the product loader; `app/utils/requested-variant.ts` holds the matching rules.
- Search keeps `CACHE_DEFAULT`: the tracking ID depends on the term, not on the visitor.
- `app/utils/element-attributes.ts` filters by an allow list, so a new setting can't leak by being forgotten.
- `app/utils/placeholder.ts` and `ProductCardPlaceholder` are shared by all sections.

### Impact on forks

- A section that relied on an unlisted prop reaching the DOM through `rest` must now pass it explicitly.
- Featured products and tabs set to "Manual" or "From a collection" with nothing selected used to show best sellers. They now show nothing on the storefront: select products, or set the source to "Auto".
- Featured product hero, shoppable video, scroll zoom, scrollytelling and lookbook items without an image used to show none and now show a placeholder image.
- A menu image matched by URL needs one entry per translated handle.

## Verification

- Unit tests: `seo-listing-titles`, `requested-variant`, `search-page`, `studio-attributes`, `placeholder-content`, `mega-menu-images`.
- `studio-attributes` renders every registered component through the real Weaverse runtime.
- Browser check of the product notice, search, collection title, mega menu and placeholder sections against the demo store.
- In Studio: select, outline and reorder sections, and follow an `elementId` anchor.
