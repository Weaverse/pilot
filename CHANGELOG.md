# Changelog

## 2026.12.29

- [breaking] Upgrade Vite+ to 1.11.1 (Vite 8.4.4) and `tsrs` to 7.1.0. Forks need `**/.server/**/*` in the `include` list of `tsconfig.json`, or `npm run build` fails to resolve `~/` imports. Only one `vp dev` can run per project, so stop `npm run dev` before `npm run dev:https` (#320)
- [breaking] `CollectionBrowseProvider` requires `id` and `productsCount`, and `CollectionView` no longer accepts `productsCount`. Forks that render Hydrogen's `CollectionView` on the same page need to remove it, or the view event is sent twice (#334)
- [breaking] Hydrogen answers `/discount/{code}` before React Router, so `app/routes/others/discount-code.tsx` is removed and a customized copy no longer runs. A link adds its code to the codes already in the cart instead of replacing them, and its redirect stays in the link's market (#319)
- [feat] Shopify app proxy URLs (`/apps/*`, `/a/*`, `/community/*`, `/tools/*`) can be served on the storefront. Off by default: list the prefixes your apps use in `app/utils/app-proxy-config.ts` (#334)
- [feat] Collection pages and `/products` send Shopify's `shopify:collection:update` event on every filter and sort change, and `/products` also sends `shopify:collection:view` (#334)
- [fix] Sorting and filtering work again on collection pages and `/products`. The first parameter in the URL was ignored since 2026.12.8. Forks based on 2026.12.8 or 2026.12.23 need the change in `app/components/product-grid/collection-browse.tsx` (#322)
- [fix] One Back returns to the unfiltered listing after several filter and sort changes, and keeps the products loaded by scrolling (#334)
- [fix] Product cards and the cart page fit a phone's screen (#333)
- [fix] Upgrade `@shopify/hydrogen` to 2026.10.5, `@weaverse/hydrogen` to 6.11.0 and React Router to 8.5.5. `shopify:page:view` no longer fires when only the variant, filter, sort or page changes, so page view counts can drop (#319)

## 2026.12.23

- [breaking] Theme text is read only from translations. Badge, quick shop, footer and announcement bar text saved in the old theme settings no longer shows, and Pilot's default text appears instead, including the demo email, address and copyright. Publish your text in the Translation Manager before deploying: see [the upgrade guide](.guides/theme-upgrades/move-theme-text-to-translation-manager.md). The unused Hotspots `description` and Blogs `layout` props are removed (#298)
- [breaking] The `OPTIONS_AS_*` lists moved from `app/components/product/product-option-values.tsx` to `app/utils/product.ts`. Forks that added option names need to move them (#302)
- [feat] Every section has a preview image, so Studio's Add Section picker shows it right away (#306)
- [feat] "Quick shop button text" in the theme settings is edited as a translation (#298)
- [fix] Visitors opening the same page in different languages at the same moment no longer get another language's content, and translation edits stay in the Studio preview after selecting another variant. Upgrade `@weaverse/hydrogen` to 6.10.1 (#316)
- [fix] The collection filter drawer follows the page's filter settings (expand filters, filter counts, swatches, "Display as button for" and max visible items) instead of always using the defaults. Stores that changed these settings will see their mobile drawer change to match the sidebar (#315)
- [fix] Switching markets keeps the selected variant (#313)
- [fix] Color swatches, size buttons, product card options and media grouping work on markets where option names are translated, and products without options no longer show a "Default Title" option there (#302, #313)
- [fix] Options with swatches in Shopify, such as `Material`, show swatches on the product page instead of links. "Display as button for" matches whole filter names, so `Shoe Size` no longer matches `Size` (#313)
- [fix] Color values without a swatch or a valid CSS color show their name instead of an empty circle (#302)
- [fix] Menu links drop Shopify's language folder, so footer headings no longer link to pages like `/zh-cn/zh` (#313)
- [fix] Redirects to translated handles replace only the handle, and structured data and blog share links keep the market prefix (#313)
- [fix] The `collection_viewed` event sent to Google Tag Manager includes `collection_id`, which is the same in every market (#313)
- [fix] The homepage uses the store's own description instead of demo text (#312)
- [fix] `/agents.md`, `/llms.txt` and `/llms-full.txt` serve Shopify's file on Oxygen instead of the shorter built-in one (#301)
- [fix] `favicon.ico` shows the Pilot icon (#310)
- [fix] Accept Node.js 26 (`^22.22.0 || ^24.11.0 || ^26.0.0`) (#305)
- [fix] `CLAUDE.md` is a regular file instead of a symlink, so creating a project on Windows works (#303)

## 2026.12.8

- [breaking] Upgrade React Router to 8.5.3. In forks, route `meta` functions and `matches` read `loaderData` instead of the removed `data`, the `v8_*` future flags are gone from `react-router.config.ts`, and Node.js 22 needs 22.22 or newer (`^22.22.0 || ^24.11.0`) (#284, #293)
- [breaking] The Oxygen Worker is built with the Vite Environment API. Forks with a customized `vite.config.ts` need the SSR build input set to `./server.ts` under `environments.ssr`, and client-only build options such as `manualChunks` under `environments.client` (#276)
- [breaking] `PUBLIC_GOOGLE_GTM_ID` only accepts Google Tag Manager container IDs (`GTM-…`). A GA4 ID (`G-…`) loaded before but sent no data; it is now ignored with a warning. Add GA4 as a Google tag inside the container (#286)
- [feat] The Studio Page Outline lists the Header, Scrolling announcements, Footer and Newsletter Popup settings. Selecting one opens its settings and highlights the element, clicking the element in the preview selects its settings, and the newsletter popup opens in the preview while it is selected (#227)
- [feat] `/agents.md`, `/llms.txt` and `/llms-full.txt` serve instructions for AI agents, from Shopify's generated file or the Storefront API (#287)
- [feat] Product cards and quick shop send Shopify's `shopify:product:view` Standard Event. Product and collection pages use Hydrogen's `<ProductView>` and `<CollectionView>`, and `ProductCard` has a new `viewContext` prop (#289)
- [fix] Pages send complete Open Graph and Twitter tags: `og:image` with its size and alt text, `og:type`, `og:site_name` and `twitter:image`. Pages without an image fall back to the shop's brand image (#287)
- [fix] `robots.txt` no longer blocks policy pages (#287)
- [fix] Redirects, canonical links and `og:url` no longer pick up React Router's `.data` suffix on client-side navigations. Loaders and actions read the page URL through `getRequestUrl` (`app/utils/request-url.ts`) instead of `request.url` (#283)
- [fix] Product, collection and search views are published once per product, collection and search term, not on every variant, sort or filter change. The cart drawer publishes `cart_viewed` each time it opens (#286)
- [fix] Switching markets is a full page load, as Hydrogen expects: the market selector moves the cart to the new market and returns to the same page there (#274)
- [fix] Paragraphs whose rich text contains block elements render as a `<div>`, which fixes the hydration error on the home page (#274)
- [fix] Upgrade `@shopify/hydrogen` to 2026.10.4, which reads category filters back from the URL, and remove Pilot's own workaround (`parseCategoryFilters`, `useActiveFilters`, `useToggleCategoryFilter`). Upgrade `@shopify/mini-oxygen` to 4.4.0 and pin the Oxygen compatibility date to `2026-10-01` in `vite.config.ts` (#274)
- [fix] Upgrade `@weaverse/hydrogen` to 6.8.0. The manifest generator and `getThemeElementProps` are imported from it, so `@weaverse/schema` is no longer a direct dependency (#287, #294, #295)
- [fix] Use Vite+ 1.8.0 for `npm run dev`, `npm run preview` and `npm start` (#272)
- [fix] Override `cross-spawn` (7.1.2, critical) and `minimatch` (11.0.10, low) past their security advisories. Both are only used by development tooling (#280)

## 2026.11.29

- [fix] The Shop Pay button follows the theme border radius instead of its built-in 12px corners (#270)
- [feat] Tabbed products tabs are uppercase and letter-spaced, with an underline that grows into the selected tab and a panel that slides in. A heading sits on the left of the tabs on wider screens; without one, the tabs are centered (#268)
- [fix] The featured product hero button keeps its own width instead of stretching across the text column (#269)
- [fix] Collection reveal uses the heading font on every row by default; alternating fonts is now opt-in (#268)
- [feat] New "Collection reveal" section: collection names set very large, one per row. Hovering a row dims the others and shows that collection's image, which follows the pointer. Rows can alternate the heading and body fonts. On touch screens the images stay hidden and the rows are plain links (#267)
- [feat] New "Collection bubbles" section: a row of round collection thumbnails with labels, centered when it fits and scrolling sideways when it doesn't (#267)
- [feat] New "Featured product hero" section: a full-bleed image with a headline and, on top of it, the featured product's card (quick shop, price, swatches), on the left or right (#267)
- [feat] New "Large wordmark" footer setting: shows the footer logo, or the shop name, across the full width at the bottom of the footer. The shop name is stretched to fit on one line whatever its length. Off by default (#266)
- [fix] Customer Account API rate limits (HTTP 429) are handled in `customerAccount.graphql`: a query is retried once when `Retry-After` is 2 seconds or less; a longer wait, a second 429 or any mutation fails with "Too many requests, please try again in N seconds." instead of an unhandled error. Mutations are never retried (#265)
- [fix] Testimonials without an author image no longer show a placeholder image: the author image input has no placeholder default, so a testimonial only shows an avatar when one is picked. The section preset still comes with images (#264)
- [fix] The cart follows the customer session through Hydrogen's cart and customer account handlers: signing in attaches the customer to the cart, signing out (including `customerAccount.logout()` from loaders) detaches them or expires the cart cookie, and first carts are created with the customer attached. Under `vite dev` the plain cart handlers stay registered, because Hydrogen 2026.10.3's customer-account package has no development build (#253)
- [fix] Google Tag Manager loads only after Shopify's Customer Privacy API allows analytics, and loads as soon as a visitor accepts the consent banner. In regions without a consent requirement it loads as before (#252)
- [fix] `window.Shopify.actions.openCart()` opens Pilot's cart drawer; the Shop Pay button is disabled whenever add to cart is (unavailable variant or a cart change in flight); product and collection views also dispatch the standard `shopify:product:view` and `shopify:collection:view` DOM events (#251)
- [fix] `robots.txt` follows Hydrogen 2026.10's guidance: blocks `/buy/`, `/api/` and `/__shopify`, disallows cart, account and search pages under every market prefix too (never `/*/cart`), drops the `/search/` exception and is served as `text/plain` with a one-day cache (#249)
- [fix] Sync Hydrogen 2026.10.3's bundled agent skills into `.agents/skills/` and `.claude/skills/`, and rename `createShopifyRouteTemplates` to `defineShopifyRouteTemplates` (#250)
- [fix] `/sitemap-weaverse.xml` answers `503` with `Retry-After` and `no-store` when Weaverse custom pages fail to load, so crawlers keep the last good sitemap instead of caching a partial one. Upgrade `@weaverse/hydrogen` to 6.6.0, whose `fetchCustomPages` rejects instead of returning a partial list (#248)
- [fix] Scrollytelling steps line up their text: the paragraph spans the text column instead of a narrower box pushed to the left, the button keeps its own width instead of stretching across the column, and new steps start left-aligned with a larger heading (5xl on desktop) and paragraph. The preset button shows its label (#246)
- [feat] New "Recently viewed" section: the products a shopper viewed before, most recent first, without the product on screen. Product pages remember up to 12 products in the browser's storage, and the new `/api/recently-viewed` route returns their cards in the shopper's market. The section hides itself on the storefront until there is a product to show (#246)
- [feat] New "Complete the look" section for product pages: a row of the products that go with the current one, from Shopify's complementary recommendations (set per product in the Search & Discovery app). The product route streams them like related products; the section hides itself on the storefront when a product has none and shows a setup hint in Studio (#246)
- [feat] New "Animated stats" section: numbers with an optional prefix, suffix and label that count up from zero the first time they scroll into view. Numbers are formatted for the shopper's market (`12.500` in `/de-de`) and keep the decimals entered; the server renders the final number, so it reads correctly without JavaScript and for visitors with reduced motion (#246)
- [feat] New "Tabbed products" section: a heading, a row of tabs and the selected tab's product row. Each tab picks its products like Featured products (best sellers, a collection or a manual list). Tabs switch without JavaScript, with the arrow keys too, and the first tab shows until another is picked (#246)
- [feat] The Promotion grid has a new "Bento" grid size: tiles of mixed sizes packed densely, 4 columns on desktop and 2 on tablets, with a slow image zoom on hover. Each promotion gets a "Tile size" setting (small, wide, tall or large) that the Bento grid uses; the 2x2, 3x3 and 4x4 grids are unchanged (#246)
- [feat] New "Shoppable video" section: a row of vertical videos, each with a card linking to its product (title, price and image). Videos play muted while on screen and pause when scrolled away or tapped; visitors with reduced motion start them themselves. A short row is centered, a long one scrolls sideways (#246)
- [feat] New "Horizontal lookbook" section: the section is pinned and vertical scroll moves a row of looks sideways, from an intro heading to the last look. Each look has an image, a shape (portrait, square, landscape or wide), a caption and an optional "Shop the look" link. Built on CSS scroll-driven animations; browsers without them and visitors with reduced motion get a row they swipe sideways (#246)
- [feat] New "Text marquee" section: large statement text scrolling continuously, one phrase per line with a separator between them. Settings for text size, outlined text, colors, loop duration, direction and pause on hover; the loop stops for visitors with reduced motion (#246)
- [feat] New "Scrollytelling" section: text steps scroll past a pinned image column, and the image of the step in the middle of the screen fades in while the other steps dim. The image sits on the left or right; on mobile each step stacks its image above its text (#246)
- [feat] New "Motion style" theme setting: `Subtle` (default) keeps today's scroll reveal with a smoother easing curve; `Expressive` travels further and slower, and section images (image with text, gallery, promotion grid, columns, featured collections) wipe in from the bottom while settling from a slight zoom (#242)
- [feat] Grid items and stacked text reveal one after another instead of all at once (#242)
- [feat] New "Hide header on scroll down" header setting: the sticky header slides away while scrolling down and returns on scroll up. Off by default (#242)
- [feat] New "Scroll zoom" section: an inset image grows to full width while the section is pinned, then its text fades in. Built on CSS scroll-driven animations; browsers without them and visitors with reduced motion see a static full-screen image (#242)
- [feat] Pilot wordmark with a compass "O" (`public/brand/pilot-wordmark.svg`, plus a reversed version for dark or transparent headers) and a matching compass SVG favicon. The favicon link now points to `favicon.svg`, with `favicon.ico` as the fallback (#242)
- [fix] Testimonials without an author image no longer render an empty image (#242)
- [fix] Visitors who turn on reduced motion in their system settings no longer see scroll reveal animations (#242)
- [breaking] `ScrollReveal` and `Section` mark their reveal state with `data-reveal` / `data-visible` attributes styled in `app/styles/app.css`, instead of Tailwind transform and opacity classes. Forks that restyled the reveal through those classes need to target the attributes (#242)

## 2026.11.23

- [fix] Upgrade `@weaverse/hydrogen` to 6.5.1. Pages with no Weaverse page assigned are detected with the SDK's `isFallback` flag instead of matching `"fallback"` in the page id: they answer 404 on the storefront and still render the placeholder in Studio (#237, #239)
- [fix] The Oxygen deploy workflow installs the Node version from `package.json` `engines` instead of `lts/*`, which had moved to Node 26. Vite+ moves to 1.7.0 and the remaining dependencies to their latest compatible releases; React Router 8 and TypeScript 7 stay held (#236)
- [fix] Override the vulnerable transitive dependencies `sharp`, `postcss-selector-parser`, `minimatch` and `body-parser` to patched releases, and bump `tailwind-merge` to 3.7.1. All are dev and build tooling; `npm audit` reports no vulnerabilities (#240)
- [fix] Weaverse custom pages emit one `<title>`, description and Open Graph/Twitter tag each: the page's Studio SEO replaces the root's tags instead of being appended after them, so the Studio SEO title is no longer overridden by the shop name. The market canonical and `hreflang` alternates are unchanged (#233)
- [fix] Section schemas use `enabled: ({ page }) => ...` instead of the deprecated `enabledOn.pages`, and `@weaverse/schema` is an explicit dev dependency of the manifest generator (#233)
- [fix] `.env.example` documents `WEAVERSE_PUBLIC_API_BASE`, the variable the SDK reads, instead of `WEAVERSE_API_BASE` (#233)
- [breaking] Remove the unregistered `ali-reviews` section, its CSP hosts (`cdn.alireviews.io`, `*.alicdn.com`), `ALI_REVIEWS_API_KEY` and the unused `useClosestWeaverseItem` hook. Forks that registered the section need to keep their own copy (#233)

## 2026.11.13

- [fix] Signing out returns the shopper to the home page of the market they were browsing (`/de-de` instead of `/`). Every sign-out, from the form or `customerAccount.logout()`, lands on `/account/signed-out`, which redirects to the market remembered in the session; the sign-out form no longer carries `return_to`. Register `<origin>/account/signed-out` as a Logout URI in the Customer Account API settings (#229)
- [breaking] The Content Security Policy is built with Hydrogen's `createContentSecurityPolicy` and the SDK's Weaverse Studio directives. It stays report-only, no longer adds the `?weaverseHost=` query to `script-src`/`connect-src` or sets `frame-ancestors *`, and uses `'unsafe-inline'` without a nonce so Oxygen's full-page cache keeps storing documents. `PUBLIC_CHECKOUT_DOMAIN` is allowed as a media source for Shopify videos served from the store's own domain. Forks that import `app/utils/csp.ts` or `useNonce` need to update (#226)
- [breaking] Markets are defined with Hydrogen 2026.10.3's `defineShopifyI18n`, keeping every market's URL prefix, and code reads `storefront.locale` instead of the deprecated `storefront.i18n`. Forks that use `I18nConfig` or `storefront.i18n` need to update (#226)
- [fix] Opening a related product card on a product page no longer logs a duplicate `image-expand` view-transition name, and the image still expands into the next product page (follow-up to #205)
- [fix] Upgrade `@shopify/hydrogen` to 2026.10.3 and `@weaverse/hydrogen` to 6.3.1, which stops Zod from logging a CSP `unsafe-eval` report (Weaverse/weaverse#595)
- [fix] The account page keeps the space between its blocks on desktop, and "Add an Address" opens the address form instead of a 404. Sections only apply their `gap` spacing when a `gap` is set, so a `space-y-*` passed in `containerClassName` also holds on large screens (#223)

## 2026.11.10

- [fix] English markets abroad format prices like their country: `/en-de` now shows `1.234,50 €` (was `€1,234.50`), and `/en-fr`, `/en-it`, `/en-nl`, `/en-es` and `/en-vn` match their native market. Markets whose country already writes prices the English way (`/en-au`, `/en-jp`, `/en-in`, ...) are unchanged. A market sets this with the new optional `priceLocale` field (defaults to `hreflang`); collection filter labels use the same format. The collection price range filter shows the market's currency symbol instead of a hardcoded `$` (#219)
- [fix] The header account icon no longer flickers or shifts the header while the login state loads: every state renders in the same 32px slot, and the icon stays visible until Shopify's account component has drawn its own button (#218)
- [fix] Pressing Enter in the header predictive search opens the search page client-side, like "View all results", instead of reloading the whole page. The search page has a submit button with an Enter icon inside the search field (#217)
- [breaking] Prices are formatted with each market's locale instead of `en-US` everywhere: `1.234,56 €` in `/de-de`, `1 234,56 €` in `/fr-fr`, `￥1,235` in `/ja-jp`. The default `en-US` market renders exactly as before, and compare-at prices use the same format as the price next to them. Forks that parse or restyle rendered price strings should check them in non-English markets (#208)
- [breaking] Collection and all-products filters and sort run on Hydrogen 2026.10's collection store. URLs use Liquid-compatible params (`filter.p.*`, `filter.v.*`, `sort_by`); pre-2026.10 filter, sort and cursor URLs answer a 301 to the new params, so shared and indexed links keep working. Pagination stays on Pilot's local port on the store's `after`/`before` cursors. Forks that build filter URLs or import the removed `filter-utils.ts` / `utils/const.ts` helpers need to update (#216)
- [fix] Markets whose Shopify language differs from their public locale (such as `/zh-hk`, `ZH_TW` in Shopify) get their Weaverse translations: Pilot passes the market to `WeaverseClient` as `locale` and drops the relabeled `weaverseStorefront()` client (#214)
- [fix] Upgrade `@weaverse/hydrogen` to 6.1.1, which stops `fetchWithCache` from sharing one cache entry across different non-string request bodies (Weaverse/weaverse#576)

## 2026.11.7

- [fix] Product page quantity no longer carries over to the next product: a newly opened product starts at 1, and the quantity selector, main and sticky Add to cart buttons and Shop Pay always use the same quantity. Choosing another variant of the same product keeps the selected quantity, and the buttons use the correct quantity even when the quantity selector section is removed (#202)
- [fix] When Weaverse content cannot be loaded, storefront pages answer `503 Service Unavailable` with `Cache-Control: no-store` and show "This page is temporarily unavailable." with a Reload page link, instead of a 404 "We've lost this page". Genuinely missing pages still answer 404; a refused or misconfigured Weaverse request answers a generic 500 without internal details. Requires the `@weaverse/hydrogen` release that adds `throwPageLoadFailures` (Weaverse/weaverse#501)
- [fix] When theme settings cannot be loaded, the header and footer show the Shopify shop name instead of the Pilot demo logo, demo social links, sample store contact details and copyright; the newsletter popup stays closed, the page is not cached, and `/manifest.webmanifest` answers 503 rather than 404 (Weaverse/weaverse#501)

## 2026.7.22

- [feature] Installable mobile app (PWA): new "Mobile app (PWA)" theme settings group (off by default). When enabled, serves a merchant-branded `/manifest.webmanifest` (name, icon, colors from theme settings with Shopify brand fallbacks), adds install head tags, registers a minimal service worker (hashed assets + CDN images only — never HTML/cart/checkout), and shows a dismissible iOS Add-to-Home-Screen hint.

## 2026.6.24

- [fix] Silence React Router v8 future-flag dev warnings by explicitly opting out of `v8_passThroughRequests` and `v8_trailingSlashAwareDataRequests` in `react-router.config.ts` (deep-merged over the Hydrogen preset; no behavior change)
- [docs] Rewrite README for an agent-first quickstart, Weaverse MCP, and refreshed stack — drops the "Who is using Weaverse/Pilot on production?" section (#440)

## 2026.3.16

- [feature] Switch versioning from semver to datetime-based (`YYYY.M.D`)
- [feature] Extract reviews API into separate route file
- [fix] Return zero-state rating instead of null to prevent layout shift
- [feature] Persist grid size preference to localStorage
- [fix] Prevent vertical scrolling in swimlane component
- [feature] Add country name display setting (short/full) to header

---

> Versioning switched from semver to datetime-based (YYYY.M.D) on 2026.3.16.
> Entries below this line use the previous format.

---

## 7.2.0

### Minor Changes

- bump version

### Patch Changes

- Updated dependencies
  - @weaverse/hydrogen@5.9.0

## 7.1.3

### Patch Changes

- bump new version
- Updated dependencies
  - @weaverse/hydrogen@5.8.9

All notable changes to **Pilot** - a production-ready Shopify Hydrogen theme built with Weaverse.

## v7.1.1 - 2025-11-07

### Patch Changes

- **Cart Component Enhancements**:
  - Refactored cart component for improved clarity and structure
  - Created Zustand store to manage cart drawer state with open/close methods
  - Added loading state with spinner to add-to-cart button
  - Fixed cart drawer animation timing and added exit animations
  - Enhanced cart line quantity adjustment with icon and error handling
  - Improved UX when adjusting cart with optimistic updates
  - Updated cart page layout to use cart data from route loader
  - Increased cart drawer width for better content display
- **Cart Summary Improvements**:
  - Integrated discount code functionality with loading state
  - Added gift card code handling and redemption functionality
  - Enhanced with detailed discount codes and actions display
  - Added cart note functionality for customer messages
  - Show skeleton loading in cart summary during updates
- **Cart Page Features**:
  - Added featured products section with suspense handling
  - Display cart best seller products only on cart page
  - Added global theme settings for cart configuration
- **UI/UX Enhancements**:
  - Added shared Banner component for consistent messaging
  - Enhanced placeholder visibility in input and textarea elements
  - Restructured CSS with default styles for inputs and textareas
  - Fixed product card background styling
  - Updated Spinner component with size prop (sm/md/lg) and numeric size/duration options
  - Refactored to use shared SpinnerIcon component
- **Updates**:
  - Updated Judge.me review store by [@hta218](https://github.com/hta218)
  - Updated PredictiveSearchButton input placeholder color
  - Enhanced biome configuration for improved linter rules
  - Updated dependencies

**Full Changelog**: [v7.1.0...v7.1.1](https://github.com/Weaverse/pilot/compare/v7.1.0...v7.1.1)

## v7.1.0 - 2025-10-22

### Patch Changes

- Fix minor bugs by [@hta218](https://github.com/hta218) in [#328](https://github.com/Weaverse/pilot/pull/328)
- Update mega menu by [@hta218](https://github.com/hta218) in [#329](https://github.com/Weaverse/pilot/pull/329)
- Update @shopify/hydrogen to v2025.7.0 by [@hta218](https://github.com/hta218) in [#330](https://github.com/Weaverse/pilot/pull/330)
- Updated dependencies

**Full Changelog**: [v7.0.0...v7.1.0](https://github.com/Weaverse/pilot/compare/v7.0.0...v7.1.0)

## v7.0.0 - 2025-10-10

### Major Changes

- **Routing System Refactoring**: Migrated from flat file-based routing to routes definitions in `routes.ts` for improved flexibility and maintainability
- **Component Improvements**:
  - Refactored AccountDetails component with improved form handling
  - Enhanced AddressBook management
  - Updated OrdersHistory component with better data handling
  - Improved profile update form styling
- **TypeScript & Type Safety**:
  - Updated type definitions across account routes
  - Fixed type inconsistencies in action functions
  - Improved review item types
- **GraphQL Optimizations**:
  - Enhanced parallel loading patterns
  - Improved query efficiency
  - Better error handling in GraphQL operations
- **Code Quality**:
  - Fixed import paths for ORDER_STATUS
  - Cleaned up discount route files
  - Removed unused storefront-api.generated.d.ts files
  - Better adherence to project conventions

**Full Changelog**: [v6.0.3...v7.0.0](https://github.com/Weaverse/pilot/compare/v6.0.3...v7.0.0)

## v6.0.3 - 2025-10-06

### Patch Changes

- Update Weaverse package to v5.5.0 by [@paul-phan](https://github.com/paul-phan) in [#325](https://github.com/Weaverse/pilot/pull/325)
- Refactored PredictiveSearchButton layout and repositioned PopularKeywords component by [@hta218](https://github.com/hta218)
- Added variant prices display and integrated JudgemeStarsRating in SingleProduct component by [@hta218](https://github.com/hta218)
- Updated default onClickEvent value to "scroll-to-section" in JudgemeStarsRating schema by [@hta218](https://github.com/hta218)
- Refactored loading state layout in JudgemeStarsRating component for improved styling by [@hta218](https://github.com/hta218)
- Refactored SingleProduct component by removing unused children prop and childTypes from schema by [@hta218](https://github.com/hta218)
- Enhanced ProductCard and ProductMedia components with view transition effects for improved user experience by [@hta218](https://github.com/hta218)
- Removed unused NavLink component and updated ProductCard to use Link component instead by [@hta218](https://github.com/hta218)
- Fix Link component to return null if missing children or text by [@hta218](https://github.com/hta218) in [#326](https://github.com/Weaverse/pilot/pull/326)

**Full Changelog**: [v6.0.0...v6.0.3](https://github.com/Weaverse/pilot/compare/v6.0.0...v6.0.3)

## v6.0.0 - 2025-09-23

### Major Changes

- **Refactored component architecture**: Removed forwardRef pattern from most components, simplifying props handling and improving maintainability
- **Enhanced Judge.me integration**: Restructured API routes for better reviews handling with new endpoint structure
- **Improved state management**: Replaced React context with Zustand store for product quantity management
- **Code organization**: Moved RevealUnderline component to proper components directory for better structure

### Features

- **Featured Products enhancements**: Added collection and manual product selection options alongside auto (best selling) mode
- **Enhanced product badges**: Added support for polymorphic components with `as` prop for flexible rendering
- **Improved product quantity component**: Added customizable label prop for better flexibility

### Bug Fixes

- Fixed import paths for RevealUnderline component across multiple files
- Removed unnecessary Biome ignore comments for console.error statements
- Fixed spacing and formatting issues in various components
- Updated API route structure for better organization

### Dependencies

- Updated @weaverse/hydrogen to latest version

**Full Changelog**: [v5.5.0...v6.0.0](https://github.com/Weaverse/pilot/compare/v5.5.0...v6.0.0)

## v5.5.0 - 2025-08-13

### Patch Changes

- Combined Listings by [@hta218](https://github.com/hta218) in [#317](https://github.com/Weaverse/pilot/pull/317)
- Updated dependencies

**Full Changelog**: [v5.4.0...v5.5.0](https://github.com/Weaverse/pilot/compare/v5.4.0...v5.5.0)

## v5.4.0 - 2025-07-22

### Patch Changes

- Shopify Bundles by [@hta218](https://github.com/hta218) in [#313](https://github.com/Weaverse/pilot/pull/313)
- Updated dependencies

**Full Changelog**: [v5.3.1...v5.4.0](https://github.com/Weaverse/pilot/compare/v5.3.1...v5.4.0)

## v5.3.1 - 2025-07-18

### Patch Changes

- Update product card, media zoom by [@hta218](https://github.com/hta218) in [#307](https://github.com/Weaverse/pilot/pull/307)
- Add Claude Code GitHub Workflow by [@hta218](https://github.com/hta218) in [#308](https://github.com/Weaverse/pilot/pull/308)
- Add `NewsletterPopup` feature with Weaverse integration by [@hta218](https://github.com/hta218) in [#309](https://github.com/Weaverse/pilot/pull/309)
- Update `biome` config and apply formatting by [@paul-phan](https://github.com/paul-phan) in [#310](https://github.com/Weaverse/pilot/pull/310)
- Downgrade React Player to version 2.16.0 by [@hta218](https://github.com/hta218) in [#312](https://github.com/Weaverse/pilot/pull/312)

**Full Changelog**: [v5.3.0...v5.3.1](https://github.com/Weaverse/pilot/compare/v5.3.0...v5.3.1)

## v5.3.0 - 2025-07-10

### Features

- Added Quick Shop functionality with modal/drawer support for instant product preview
- Introduced new `VariantSelector` component for better variant selection UX
- Added image loading states to product cards

### Improvements

- Replaced custom modals with Radix UI Dialog components
- Enhanced product card variant handling and responsiveness
- Added `.editorconfig` for consistent code formatting
- Improved image aspect ratio calculations with new utility functions

### Removed

- Deprecated components: `ProductForm`, `SingleProductVariantSelector`, and custom `Modal`

### UI/UX

- Better loading skeletons with visual feedback
- Consistent class ordering across project

**Full Changelog**: [v5.2.1...v5.3.0](https://github.com/Weaverse/pilot/compare/v5.2.1...v5.3.0)

## v5.2.1 - 2025-07-01

### Patch Changes

- Update hero video section by [@hta218](https://github.com/hta218) in [#302](https://github.com/Weaverse/pilot/pull/302)
- Fix SingleProduct section, update Weaverse components' types by [@hta218](https://github.com/hta218) in [#303](https://github.com/Weaverse/pilot/pull/303)
- Handle variant selector for Single Product section by [@hta218](https://github.com/hta218) in [#304](https://github.com/Weaverse/pilot/pull/304)
- Remove hideUnavailableOptions from SingleProductData and schema by [@hta218](https://github.com/hta218) in [#305](https://github.com/Weaverse/pilot/pull/305)

**Full Changelog**: [v5.2.0...v5.2.1](https://github.com/Weaverse/pilot/compare/v5.2.0...v5.2.1)

## v5.2.0 - 2025-06-30

### Patch Changes

- Update types by [@paul-phan](https://github.com/paul-phan) in [#297](https://github.com/Weaverse/pilot/pull/297)
- Hydrogen 2025.1.4 updates by [@hta218](https://github.com/hta218) in [#300](https://github.com/Weaverse/pilot/pull/300)
- Updated dependencies

**Full Changelog**: [v5.1.6...v5.2.0](https://github.com/Weaverse/pilot/compare/v5.1.6...v5.2.0)

## v5.1.6 - 2025-06-12

### Patch Changes

- TailwindCSS v4 & inspector to settings migration by [@paul-phan](https://github.com/paul-phan) in [#295](https://github.com/Weaverse/pilot/pull/295)
- change HydrogenComponentSchema to `createSchema` by [@paul-phan](https://github.com/paul-phan) in [#296](https://github.com/Weaverse/pilot/pull/296)
- Update docs, update new schema creation by [@hta218](https://github.com/hta218) in [#298](https://github.com/Weaverse/pilot/pull/298)
- Update @weaverse/hydrogen by [@hta218](https://github.com/hta218) in [#299](https://github.com/Weaverse/pilot/pull/299)

**Full Changelog**: [v5.1.0...v5.1.6](https://github.com/Weaverse/pilot/compare/v5.1.0...v5.1.6)

## v5.1.0 - 2025-06-05

### Patch Changes

- Migrate to React 19 & React Router v7 by [@paul-phan](https://github.com/paul-phan) in [#288](https://github.com/Weaverse/pilot/pull/288)
- Update biome version to 2.0.0-beta.5 by [@paul-phan](https://github.com/paul-phan) in [#291](https://github.com/Weaverse/pilot/pull/291)
- Tailwindcss v4 by [@hta218](https://github.com/hta218) in [#290](https://github.com/Weaverse/pilot/pull/290)

**Full Changelog**: [v5.0.0...v5.1.0](https://github.com/Weaverse/pilot/compare/v5.0.0...v5.1.0)

## v5.0.0 - 2025-05-27

### Major Changes

- Upgrade to React Router v7 & React 19 support

**Full Changelog**: [v3.5.5...v5.0.0](https://github.com/Weaverse/pilot/compare/v3.5.5...v5.0.0)

## v3.5.5 - 2025-04-15

### Patch Changes

- Center images in typography using Tailwind config by [@hta218](https://github.com/hta218) in [#271](https://github.com/Weaverse/pilot/pull/271)
- Update support Remix singleFetch by [@paul-phan](https://github.com/paul-phan) in [#274](https://github.com/Weaverse/pilot/pull/274)
- Fix country selector by [@hta218](https://github.com/hta218) in [#275](https://github.com/Weaverse/pilot/pull/275)
- Fix outline style in VariantOption component by [@hta218](https://github.com/hta218) in [#278](https://github.com/Weaverse/pilot/pull/278)

**Full Changelog**: [v3.5.2...v3.5.5](https://github.com/Weaverse/pilot/compare/v3.5.2...v3.5.5)

## v3.5.2 - 2025-02-13

### Patch Changes

- Enhance media zoom modal by [@hta218](https://github.com/hta218) in [#266](https://github.com/Weaverse/pilot/pull/266)
- Update image usages by [@hta218](https://github.com/hta218) in [#267](https://github.com/Weaverse/pilot/pull/267)
- Update collection list and blog list by [@hta218](https://github.com/hta218) in [#270](https://github.com/Weaverse/pilot/pull/270)

**Full Changelog**: [v3.5.0...v3.5.2](https://github.com/Weaverse/pilot/compare/v3.5.0...v3.5.2)

## v3.5.0 - 2025-02-05

### Patch Changes

- Add product cards & badges settings, update product card display by [@hta218](https://github.com/hta218) in [#259](https://github.com/Weaverse/pilot/pull/259)
- Add blurry loading effect `Image`, enhance product card & badges style by [@hta218](https://github.com/hta218) in [#260](https://github.com/Weaverse/pilot/pull/260)
- Add types for image, update product card images transition by [@hta218](https://github.com/hta218) in [#261](https://github.com/Weaverse/pilot/pull/261)
- Fix image loading state when being cached by browser & fix badge style by [@hta218](https://github.com/hta218) in [#262](https://github.com/Weaverse/pilot/pull/262)
- Update product card content layout, update collection filters schema by [@hta218](https://github.com/hta218) in [#263](https://github.com/Weaverse/pilot/pull/263)

**Full Changelog**: [v3.4.2...v3.5.0](https://github.com/Weaverse/pilot/compare/v3.4.2...v3.5.0)

## v3.4.2 - 2024-12-27

### Patch Changes

- Refine collection page, update sections by [@hta218](https://github.com/hta218) in [#252](https://github.com/Weaverse/pilot/pull/252)
- Update README with new demo images by [@hta218](https://github.com/hta218) in [#254](https://github.com/Weaverse/pilot/pull/254)
- Update SEO, update judgeme reviews, fix minor bugs by [@hta218](https://github.com/hta218) in [#255](https://github.com/Weaverse/pilot/pull/255)
- Update codegen configs, update deps, make filters sticky & add Product Card settings by [@hta218](https://github.com/hta218) in [#256](https://github.com/Weaverse/pilot/pull/256)
- Update swatches configs query and render in filter and variant option component by [@hta218](https://github.com/hta218) in [#257](https://github.com/Weaverse/pilot/pull/257)
- Add a flag to prioritize custom color over variant image by [@hta218](https://github.com/hta218) in [#258](https://github.com/Weaverse/pilot/pull/258)

**Full Changelog**: [v3.3.0...v3.4.2](https://github.com/Weaverse/pilot/compare/v3.3.0...v3.4.2)

## v3.3.0 - 2024-12-23

### Patch Changes

- Upgrade deps by [@paul-phan](https://github.com/paul-phan) in [#247](https://github.com/Weaverse/pilot/pull/247)
- Update newsletter form, integrate with Klaviyo by [@viethung26](https://github.com/viethung26) in [#248](https://github.com/Weaverse/pilot/pull/248)
- Update account page, refactor theme, update tailwind & vite configs by [@hta218](https://github.com/hta218) in [#249](https://github.com/Weaverse/pilot/pull/249)
- Update customer address form, update button animation config by [@hta218](https://github.com/hta218) in [#250](https://github.com/Weaverse/pilot/pull/250)
- Update order & collection list routes by [@hta218](https://github.com/hta218) in [#251](https://github.com/Weaverse/pilot/pull/251)

**Full Changelog**: [v3.2.3...v3.3.0](https://github.com/Weaverse/pilot/compare/v3.2.3...v3.3.0)

## v3.2.3 - 2024-12-17

### Patch Changes

- Prevent scroll reset when using price range or clear filters by @hta218 in #238
- Clean up theme by @hta218 in #239
- Fix filters and update banner height in collection details page by @hta218 in #240
- Restructuring theme, remove unused module components by @hta218 in #241
- Update all products route layout by @hta218 in #242
- Update search page layout, update routes' breadcrumb by @hta218 in #243
- Update search page & predictive search, simplify structure, fix minor bugs by @hta218 in #244
- Update footer newsletter by @hta218 in #245
- Fix search page, fix get colors configs from metaobject, update policies and regular pages layout by @hta218 in #246

## v3.2.2 - 2024-12-14

### Patch Changes

- Simplify header, clean up theme by [@hta218](https://github.com/hta218) in [#234](https://github.com/Weaverse/pilot/pull/234)
- Add more settings for collection details, fix header style by [@hta218](https://github.com/hta218) in [#235](https://github.com/Weaverse/pilot/pull/235)
- Use `metaobject` entries for colors swatches by [@hta218](https://github.com/hta218) in [#236](https://github.com/Weaverse/pilot/pull/236)
- Refactor price range component to handle no price filter in params by [@hta218](https://github.com/hta218) in [#237](https://github.com/Weaverse/pilot/pull/237)

**Full Changelog**: [v3.2.1...v3.2.2](https://github.com/Weaverse/pilot/compare/v3.2.1...v3.2.2)

## v3.2.1 - 2024-12-13

### Patch Changes

- Add option to display color filters as swatches by @hta218 in #230
- Fix header issues by @hta218 in #231
- Add clear filters functionality, update filters styles by @hta218 in #232
- Improve collection filters, fix minor bugs by @hta218 in #233

## v3.2.0 - 2024-12-10

### Patch Changes

- Refine theme by [@hta218](https://github.com/hta218) in [#226](https://github.com/Weaverse/pilot/pull/226)
- Update collection filters by [@hta218](https://github.com/hta218) in [#227](https://github.com/Weaverse/pilot/pull/227)
- Update package lock file by [@hta218](https://github.com/hta218) in [#228](https://github.com/Weaverse/pilot/pull/228)
- Update products pagination by [@hta218](https://github.com/hta218) in [#229](https://github.com/Weaverse/pilot/pull/229)

**Full Changelog**: [v3.1.0...v3.2.0](https://github.com/Weaverse/pilot/compare/v3.1.0...v3.2.0)

## v3.1.0 - 2024-11-26

### Patch Changes

- Fix minor style judgeme review section by [@dangthang1903](https://github.com/dangthang1903) in [#216](https://github.com/Weaverse/pilot/pull/216)
- Update Judgeme reviews design when review not found by [@dangthang1903](https://github.com/dangthang1903) in [#217](https://github.com/Weaverse/pilot/pull/217)
- deps: update to Hydrogen 2024.10 by [@paul-phan](https://github.com/paul-phan) in [#219](https://github.com/Weaverse/pilot/pull/219)
- Add support for animations by [@viethung26](https://github.com/viethung26) in [#220](https://github.com/Weaverse/pilot/pull/220)
- Update menu functionality by [@hta218](https://github.com/hta218) in [#225](https://github.com/Weaverse/pilot/pull/225)

**Full Changelog**: [v3.0.3...v3.1.0](https://github.com/Weaverse/pilot/compare/v3.0.3...v3.1.0)

## v3.0.3 - 2024-10-16

### Patch Changes

- Refactoring sections by [@hta218](https://github.com/hta218) in [#207](https://github.com/Weaverse/pilot/pull/207)
- Update account pages by [@viethung26](https://github.com/viethung26) in [#208](https://github.com/Weaverse/pilot/pull/208)
- Fix bug swiper for product media by [@dangthang1903](https://github.com/dangthang1903) in [#209](https://github.com/Weaverse/pilot/pull/209)
- Fix product loaded on scroll by [@paul-phan](https://github.com/paul-phan) in [#210](https://github.com/Weaverse/pilot/pull/210)
- Update product card & quick shop by [@hta218](https://github.com/hta218) in [#211](https://github.com/Weaverse/pilot/pull/211)
- Update judgeme review with new design by [@dangthang1903](https://github.com/dangthang1903) in [#212](https://github.com/Weaverse/pilot/pull/212)
- Fix issue style judgeme review by [@dangthang1903](https://github.com/dangthang1903) in [#214](https://github.com/Weaverse/pilot/pull/214)

**Full Changelog**: [v3.0.2...v3.0.3](https://github.com/Weaverse/pilot/compare/v3.0.2...v3.0.3)

## v3.0.2 - 2024-09-06

### Patch Changes

- Fix cart logic by [@hta218](https://github.com/hta218) in [#204](https://github.com/Weaverse/pilot/pull/204)
- Update csp configs by [@paul-phan](https://github.com/paul-phan) in [#205](https://github.com/Weaverse/pilot/pull/205)

**Full Changelog**: [v3.0.1...v3.0.2](https://github.com/Weaverse/pilot/compare/v3.0.1...v3.0.2)

## v3.0.1 - 2024-08-20

### Patch Changes

- Update desktop menu by [@viethung26](https://github.com/viethung26) in [#194](https://github.com/Weaverse/pilot/pull/194)
- Refactor project structure by [@hta218](https://github.com/hta218) in [#199](https://github.com/Weaverse/pilot/pull/199)

**Full Changelog**: [v2.8.2...v3.0.1](https://github.com/Weaverse/pilot/compare/v2.8.2...v3.0.1)

## v2.8.2 - 2024-08-15

### Patch Changes

- Add Header & Footer by [@viethung26](https://github.com/viethung26) in [#184](https://github.com/Weaverse/pilot/pull/184)
- Add Marquee component by [@viethung26](https://github.com/viethung26) in [#185](https://github.com/Weaverse/pilot/pull/185)
- Fix announcement bar by [@viethung26](https://github.com/viethung26) in [#186](https://github.com/Weaverse/pilot/pull/186)
- Update to latest Hydrogen & Weaverse (August 2024) by [@paul-phan](https://github.com/paul-phan) in [#190](https://github.com/Weaverse/pilot/pull/190)
- Optimize configs by [@viethung26](https://github.com/viethung26) in [#191](https://github.com/Weaverse/pilot/pull/191)
- Cleaning up by [@paul-phan](https://github.com/paul-phan) in [#192](https://github.com/Weaverse/pilot/pull/192)

**Full Changelog**: [v2.7.7...v2.8.2](https://github.com/Weaverse/pilot/compare/v2.7.7...v2.8.2)

## v2.7.7 - 2024-07-30

### Patch Changes

- Update footer by [@viethung26](https://github.com/viethung26) in [#182](https://github.com/Weaverse/pilot/pull/182)

**Full Changelog**: [v2.7.6...v2.7.7](https://github.com/Weaverse/pilot/compare/v2.7.6...v2.7.7)

## v2.7.6 - 2024-07-25

### Patch Changes

- Add view transition for product image by [@paul-phan](https://github.com/paul-phan) in [#178](https://github.com/Weaverse/pilot/pull/178)
- Optimize pdp rendering by [@paul-phan](https://github.com/paul-phan) in [#179](https://github.com/Weaverse/pilot/pull/179)
- Update sections presets and structure by [@hta218](https://github.com/hta218) in [#180](https://github.com/Weaverse/pilot/pull/180)
- Add `NewsLetter` section by [@hta218](https://github.com/hta218) in [#181](https://github.com/Weaverse/pilot/pull/181)

**Full Changelog**: [v2.7.4...v2.7.6](https://github.com/Weaverse/pilot/compare/v2.7.4...v2.7.6)

## v2.7.4 - 2024-07-21

### Patch Changes

- Update Product Media to use `swiper` slider by [@hta218](https://github.com/hta218) in [#177](https://github.com/Weaverse/pilot/pull/177)

**Full Changelog**: [v2.7.3...v2.7.4](https://github.com/Weaverse/pilot/compare/v2.7.3...v2.7.4)

## v2.7.3 - 2024-07-19

### Patch Changes

- Update Header by [@viethung26](https://github.com/viethung26) in [#167](https://github.com/Weaverse/pilot/pull/167)
- Update linters by [@paul-phan](https://github.com/paul-phan) in [#169](https://github.com/Weaverse/pilot/pull/169)
- Update sections by [@hta218](https://github.com/hta218) in [#170](https://github.com/Weaverse/pilot/pull/170)
- Refactoring by [@hta218](https://github.com/hta218) in [#171](https://github.com/Weaverse/pilot/pull/171)
- Update header by [@viethung26](https://github.com/viethung26) in [#168](https://github.com/Weaverse/pilot/pull/168)
- Fix minor bugs by [@hta218](https://github.com/hta218) in [#172](https://github.com/Weaverse/pilot/pull/172)
- Update header by [@hta218](https://github.com/hta218) in [#173](https://github.com/Weaverse/pilot/pull/173)
- Hydrogen 2024-07 by [@paul-phan](https://github.com/paul-phan) in [#174](https://github.com/Weaverse/pilot/pull/174)
- Upgrade Hydrogen to v2024-7 by [@paul-phan](https://github.com/paul-phan) in [#175](https://github.com/Weaverse/pilot/pull/175)
- Update theme settings by [@hta218](https://github.com/hta218) in [#176](https://github.com/Weaverse/pilot/pull/176)

**Full Changelog**: [v2.6.17...v2.7.3](https://github.com/Weaverse/pilot/compare/v2.6.17...v2.7.3)

## v2.6.17 - 2024-07-08

### Patch Changes

- Update header, drawer and filter by [@viethung26](https://github.com/viethung26) in [#165](https://github.com/Weaverse/pilot/pull/165)
- Fix `HeroVideo` SSR issue by [@hta218](https://github.com/hta218) in [#166](https://github.com/Weaverse/pilot/pull/166)

**Full Changelog**: [v2.6.16...v2.6.17](https://github.com/Weaverse/pilot/compare/v2.6.16...v2.6.17)

## v2.6.16 - 2024-07-07

### Patch Changes

- Update sections by [@hta218](https://github.com/hta218) in [#135](https://github.com/Weaverse/pilot/pull/135)
- Revert @shopify/hydrogen back to 2024.4.1 since it bug in Windows by [@paul-phan](https://github.com/paul-phan) in [#136](https://github.com/Weaverse/pilot/pull/136)
- revert cli-hydrogen to v8.0.4 by [@paul-phan](https://github.com/paul-phan) in [#137](https://github.com/Weaverse/pilot/pull/137)
- update Hydrogen v2024.4.4 (but keep cli-hydrogen v8.0.4) by [@paul-phan](https://github.com/paul-phan) in [#139](https://github.com/Weaverse/pilot/pull/139)
- update header by [@viethung26](https://github.com/viethung26) in [#140](https://github.com/Weaverse/pilot/pull/140)
- Apply optimistic cart by [@paul-phan](https://github.com/paul-phan) in [#141](https://github.com/Weaverse/pilot/pull/141)
- fix cart style by [@paul-phan](https://github.com/paul-phan) in [#145](https://github.com/Weaverse/pilot/pull/145)
- Update Hydrogen v2024.4.7 by [@paul-phan](https://github.com/paul-phan) in [#146](https://github.com/Weaverse/pilot/pull/146)
- update drawer and header by [@viethung26](https://github.com/viethung26) in [#150](https://github.com/Weaverse/pilot/pull/150)
- update menu by [@viethung26](https://github.com/viethung26) in [#151](https://github.com/Weaverse/pilot/pull/151)
- Update components schema. add `Featured Collections` section by [@hta218](https://github.com/hta218) in [#155](https://github.com/Weaverse/pilot/pull/155)
- update header by [@viethung26](https://github.com/viethung26) in [#159](https://github.com/Weaverse/pilot/pull/159)
- fix drawer by [@viethung26](https://github.com/viethung26) in [#160](https://github.com/Weaverse/pilot/pull/160)
- Update sections by [@hta218](https://github.com/hta218) in [#163](https://github.com/Weaverse/pilot/pull/163)

**Full Changelog**: [v2.6.14...v2.6.16](https://github.com/Weaverse/pilot/compare/v2.6.14...v2.6.16)

## v2.6.14 - 2024-06-09

### Patch Changes

- Fix missing styleSrc from Weaverse by [@paul-phan](https://github.com/paul-phan) in [#133](https://github.com/Weaverse/pilot/pull/133)
- Update `weaverse` package, fix loader func type by [@hta218](https://github.com/hta218) in [#134](https://github.com/Weaverse/pilot/pull/134)

**Full Changelog**: [v2.6.13...v2.6.14](https://github.com/Weaverse/pilot/compare/v2.6.13...v2.6.14)

## v2.6.13 - 2024-06-07

### Patch Changes

- Update sections by [@hta218](https://github.com/hta218) in [#126](https://github.com/Weaverse/pilot/pull/126)
- add predictive search by [@viethung26](https://github.com/viethung26) in [#125](https://github.com/Weaverse/pilot/pull/125)
- Refactor, Add predictive search by [@paul-phan](https://github.com/paul-phan) in [#127](https://github.com/Weaverse/pilot/pull/127)
- add quick modal and update header by [@viethung26](https://github.com/viethung26) in [#130](https://github.com/Weaverse/pilot/pull/130)

**Full Changelog**: [v2.6.10...v2.6.13](https://github.com/Weaverse/pilot/compare/v2.6.10...v2.6.13)

## v2.6.10 - 2024-05-26

### Patch Changes

- Add global loading component by [@paul-phan](https://github.com/paul-phan) in [#111](https://github.com/Weaverse/pilot/pull/111)
- Update to latest Hydrogen version by [@paul-phan](https://github.com/paul-phan) in [#113](https://github.com/Weaverse/pilot/pull/113)
- Refactor by [@paul-phan](https://github.com/paul-phan) in [#115](https://github.com/Weaverse/pilot/pull/115)
- Weaverse v3.1.7 by [@paul-phan](https://github.com/paul-phan) in [#116](https://github.com/Weaverse/pilot/pull/116)
- Update .gitignore to include pnpm lock file by [@hta218](https://github.com/hta218) in [#118](https://github.com/Weaverse/pilot/pull/118)
- Refactor, update Weaverse v3.1.9 by [@paul-phan](https://github.com/paul-phan) in [#120](https://github.com/Weaverse/pilot/pull/120)
- Refactoring theme, update sections by [@hta218](https://github.com/hta218) in [#121](https://github.com/Weaverse/pilot/pull/121)

**Full Changelog**: [v2.6.5...v2.6.10](https://github.com/Weaverse/pilot/compare/v2.6.5...v2.6.10)

## v2.6.5 - 2024-04-26

### Patch Changes

- add contact form by [@viethung26](https://github.com/viethung26) in [#103](https://github.com/Weaverse/pilot/pull/103)
- Migrate to Vite by [@paul-phan](https://github.com/paul-phan) in [#106](https://github.com/Weaverse/pilot/pull/106)
- Update Cart & New Analytics integration by [@paul-phan](https://github.com/paul-phan) in [#107](https://github.com/Weaverse/pilot/pull/107)
- Update theme schema & atom components by [@hta218](https://github.com/hta218) in [#109](https://github.com/Weaverse/pilot/pull/109)

**Full Changelog**: [v2.5.3...v2.6.5](https://github.com/Weaverse/pilot/compare/v2.5.3...v2.6.5)

## v2.5.3 - 2024-04-11

### Patch Changes

- Add Product List demo by [@paul-phan](https://github.com/paul-phan) in [#100](https://github.com/Weaverse/pilot/pull/100)
- Add /cart/add route by [@paul-phan](https://github.com/paul-phan) in [#101](https://github.com/Weaverse/pilot/pull/101)
- Update image hotspot and description by [@dangthang1903](https://github.com/dangthang1903) in [#102](https://github.com/Weaverse/pilot/pull/102)
- Refactor components/sections by [@hta218](https://github.com/hta218) in [#104](https://github.com/Weaverse/pilot/pull/104)

**Full Changelog**: [v2.5.1...v2.5.3](https://github.com/Weaverse/pilot/compare/v2.5.1...v2.5.3)

## v2.5.1 - 2024-02-28

### Patch Changes

- Update `@weaverse/hydrogen` dependency by [@hta218](https://github.com/hta218) in [#98](https://github.com/Weaverse/pilot/pull/98)

**Full Changelog**: [v2.5.0...v2.5.1](https://github.com/Weaverse/pilot/compare/v2.5.0...v2.5.1)

## v2.5.0 - 2024-02-28

### Patch Changes

- Weaverse SDKs v2.8.11 by [@paul-phan](https://github.com/paul-phan) in [#77](https://github.com/Weaverse/pilot/pull/77)
- Fix Single product demo by [@paul-phan](https://github.com/paul-phan) in [#79](https://github.com/Weaverse/pilot/pull/79)
- Experimenting View Transition API by [@paul-phan](https://github.com/paul-phan) in [#81](https://github.com/Weaverse/pilot/pull/81)
- Replace google font with @fontsource/roboto by [@paul-phan](https://github.com/paul-phan) in [#82](https://github.com/Weaverse/pilot/pull/82)
- Add package-lock.json file as npm ci will require it for build by [@paul-phan](https://github.com/paul-phan) in [#83](https://github.com/Weaverse/pilot/pull/83)
- Update product page by [@viethung26](https://github.com/viethung26) in [#85](https://github.com/Weaverse/pilot/pull/85)
- Add more sections/components by [@paul-phan](https://github.com/paul-phan) in [#87](https://github.com/Weaverse/pilot/pull/87)
- Weaverse SDKs v2.9.0 by [@paul-phan](https://github.com/paul-phan) in [#88](https://github.com/Weaverse/pilot/pull/88)
- Ignore script by default since we got bug throw from @shopify/oxygen by [@paul-phan](https://github.com/paul-phan) in [#89](https://github.com/Weaverse/pilot/pull/89)
- Fix minor bugs by [@viethung26](https://github.com/viethung26) in [#90](https://github.com/Weaverse/pilot/pull/90)
- Update support for custom page template by [@paul-phan](https://github.com/paul-phan) in [#93](https://github.com/Weaverse/pilot/pull/93)
- Fix Input type prop not being passed by [@paul-phan](https://github.com/paul-phan) in [#94](https://github.com/Weaverse/pilot/pull/94)
- Update project to use new Customer Account API by [@paul-phan](https://github.com/paul-phan) in [#95](https://github.com/Weaverse/pilot/pull/95)

**Full Changelog**: [v2.4.2...v2.5.0](https://github.com/Weaverse/pilot/compare/v2.4.2...v2.5.0)

## v2.4.2 - 2024-01-09

### Patch Changes

- Update collection header section by @dangthang1903 in #53
- Add count down section by @dangthang1903 in #52
- Add deploy to Vercel button by @paul-phan in #55
- Update more sections by @dangthang1903 in #57
- add swatches by @viethung26 in #62
- update swatch by @viethung26 in #64
- update Weaverse SDKs v2.8.1 by @paul-phan in #65
- Update more sections and add component button by @dangthang1903 in #58
- add product media by @viethung26 in #67
- Update image with text section by @dangthang1903 in #68
- remove git-hooks by @paul-phan in #69
- fix minor bug by @viethung26 in #71
- Update toolbar for child components by @dangthang1903 in #74
- add metaobject demo section by @viethung26 in #75

## v2.3.1 - 2023-11-19

### Patch Changes

- Refactoring sections
- Add `Single Product` component
- Integrating with Judgeme reviews app
- Updating weaverse sdks

**Full Changelog**: [v2.3.0...v2.3.1](https://github.com/Weaverse/pilot/compare/v2.3.0...v2.3.1)

## v2.3.0 - 2023-11-06

### Minor Changes

- Upgrade to `remix@v2`
- Add more sections
- Fix minor bugs

**Full Changelog**: [v2.2.4...v2.3.0](https://github.com/Weaverse/pilot/compare/v2.2.4...v2.3.0)

## v2.2.4 - 2023-10-07

### Patch Changes

- Upgrade `@weaverse/hydrogen` to `v2.1.2`
- Save `cache` & `waitUntil` to weaverse client
- Fix the Pagination component to use `forwardRef`
- Enhance Cart with Optimistic UI

**Full Changelog**: [v2.2.3...v2.2.4](https://github.com/Weaverse/pilot/compare/v2.2.3...v2.2.4)

## v2.2.3 - 2023-10-06

### Minor Changes

- Upgrade `@weaverse/hydrogen` to `v2.1.0`
- Load Weaverse's page **without** needing to pass loader's `args`
- `weaverse` client is now available in component's loader function
- Added 2 new sections: **Collection Hero** & **Hero Image** by [@dangthang1903](https://github.com/dangthang1903)

**Full Changelog**: [v2.2.3](https://github.com/Weaverse/pilot/commits/v2.2.3)
