# AGENTS.md

This file provides guidance to AI agents (Claude, GitHub Copilot, Cursor, etc.) when working with code in this repository.

> **Canonical agent instructions:** `AGENTS.md` is the source of truth and may always be updated. Root `CLAUDE.md` is a regular file that only imports it (`@AGENTS.md`), so the template installs on Windows without symlinks. Never turn it into a copy or a symlink. Push completed instruction changes to the repository's default branch.

## Spec Maintenance
> **Required SDD convention:** Every agent MUST read and follow [`.claude/rules/spec-driven-development.md`](./.claude/rules/spec-driven-development.md), the canonical companion rule. Summary only:

- **Issue-first, single-spec**: issues own owner/priority/milestone/status/discussion; one spec file owns requirements, acceptance, approach, and verification; PRs own evidence. Never mirror the same metadata or checklist in two places.
- Issue-governed work links to its real GitHub issue before implementation. Follow the repo's branch/release policy; resolve both the PR base and the remote default. Default-targeting PRs that fully resolve the issue use a closing keyword; legitimate non-default PRs use GitHub's explicit Development link. Read the link back either way; never retarget a PR just to link it.
- Before creating an issue, search related `Weaverse` issues in all states (open and closed). Reuse a matching one, even if closed; if its scope changed, editing the issue body is an external write that needs approval for that issue and payload (read it first, preserve history/metadata, read back). Create new only when no genuine match exists. Reopen only when work actually resumes within authorization.
- Small clear bugs/maintenance use the issue as the mini-spec. Substantive work uses one flat file `.weaverse/specs/YYYY-MM-DD-what-update.md` (single hyphen after the date; no feature folder or per-spec `README.md`; sections Outcome; Scope & contract; Acceptance; Approach; Verification). No new `plan.md`/`work-logs.md`/`design.md`/`tasks.md`/`handoff.md` by default.
- Search existing specs and linked issues first; update the closest canonical spec in place. The filename date is the creation date: never rename the file on update. Leave untouched legacy `.weaverse/specs/YYYY-MM-DD--title/` folders as they are; when substantively editing one, consolidate that outcome into one flat spec file so only one maintained contract remains.
- Requirements are concise, portable, professionally revised (no raw chat or private source paths); always redact secrets and private session material.

## Companion Guides

- **`.agents/weaverse.md`** — required reading before changing any component
  schema, section, or the component registry. Covers the generated component
  manifest, sensitivity marking, and safe composition.
- **`DESIGN.md`** — brand tokens, accessibility requirements, component rules,
  and prohibited patterns.
- **`.agents/skills/` and `.claude/skills/`** — Hydrogen's own skills, copied
  from `@shopify/hydrogen` by `npx @shopify/hydrogen skills sync`. Don't edit
  them; re-run the sync after upgrading `@shopify/hydrogen` (`npm run dev`
  warns when they drift).

Weaverse schema changes must be accompanied by a regenerated manifest:

```bash
npm run weaverse:manifest   # regenerate .weaverse/component-manifest.json
npm run weaverse:audit      # check registrations and setting sensitivity
```

CI fails when the committed manifest is stale.

## Project Overview

This is **Pilot**, a Shopify Hydrogen theme powered by Weaverse - a visual page builder for Hydrogen storefronts. The project is built with React 19, TypeScript, React Router 8, Tailwind CSS v4, and Vite+ static checks. It runs on the Node.js ranges declared in `package.json`.

## Architecture Overview

### Route Structure
Routes are defined in `app/routes.ts` using React Router 8's programmatic routing. All routes support internationalization via the `:locale?` prefix:
- Homepage: `routes/home.tsx`
- Products: `routes/products/product.tsx` (`:productHandle`)
- Collections: `routes/collections/collection.tsx` (`:collectionHandle`)
- Account: `routes/account/*` (layout-based with nested routes)
- API routes: `routes/api/*`
- Cart operations: `routes/cart/*`
- Policies & Pages: `routes/pages/regular-page.tsx`, `routes/policies/policy.tsx`
- Blogs: `routes/blogs/blog.tsx`, `routes/blogs/article.tsx`
- SEO: `routes/seo/robots.ts`, `routes/seo/sitemap.ts`

**Hydrogen-owned routes**: `@shopify/hydrogen` 2026.10 is a request-handler library. `server.ts` builds the request context (`app/.server/context.ts`) and calls `handleShopifyRoutes` before React Router, so these paths are answered there and must not get route files: `/api/cart` (plus Pilot's `/api/cart/buyer-identity` and `/api/cart/gift-cards` in `app/.server/cart.ts`), `/api/predictive-search`, `/api/account/token`, the Storefront API proxy (`/api/{version}/graphql.json`, `/__shopify/*`), `/checkout`, cart and buy permalinks with `payment` (Shop Pay), discount links (`/discount/{code}`), and Customer Account OAuth (`/account/login|authorize|refresh|logout`). Except for discount links, which keep their market prefix (`/{locale}/discount/{code}`), these paths are never market-prefixed; the market comes from the page's `Referer` (`resolveRequestLocale`). Link to the account paths with plain `<a>`/`<form>`, not `<Link>`/`<Form>`.

**App proxy URLs** (`/apps/*`, `/a/*`, `/community/*`, `/tools/*`): off by default. To serve pages of installed Shopify apps, list the prefixes they use in `app/utils/app-proxy-config.ts`, the only file to edit. An enabled prefix is answered in `server.ts` before React Router, so it must not overlap a route or a Weaverse custom page, and the app's HTML and scripts run on the storefront's origin: enable only prefixes of trusted apps. Responses are never cached. A market-prefixed app URL goes to the store's folder for that language (`/de-de/apps/x` to `/de/apps/x`); map it in `APP_PROXY_STORE_FOLDERS` when the store publishes another folder or none. Link to app pages with the theme's `Link`, which loads the document for them, or a plain `<a>`, never React Router's `Link` or `navigate`.

**Markets**: Switching markets is a full page load, as Hydrogen expects (one locale per page load: `<ShopifyScripts>`, analytics, consent and third-party scripts start once with the document's market). The market selector (`app/components/layout/country-selector/market-form.tsx`) posts to `/api/cart/buyer-identity`, which moves the cart to the new market and redirects to the same page in that market. Don't turn it into a client-side navigation. Links inside one market stay client-side. `/{locale}/cart/checkout` also moves the cart to the URL's market before redirecting to checkout. In development, Hydrogen's `no LocaleProvider` warning on market-prefixed pages is expected ([#278](https://github.com/Weaverse/pilot/issues/278)).

**Adding New Routes**: Always add new routes to `app/routes.ts` using the `route()`, `index()`, `layout()`, and `prefix()` helpers from `@react-router/dev/routes`. Non-HTML resource routes served from the site root (e.g. `robots.txt`, `manifest.webmanifest`) are registered top-level, outside the `:locale?` prefix. Market-prefixed resource routes (no default export) go under the `routes/market-guard-resources.ts` layout, not the page layout: their requests skip layout loaders, so only its middleware 404s unsupported markets.

### Key Architectural Patterns

1. **Parallel Data Loading**: Every page route loads Weaverse data alongside GraphQL queries using `Promise.all()`:
   ```typescript
   const [{ shop, product }, weaverseData, productReviews] = await Promise.all([
     storefront
       .graphql(PRODUCT_QUERY, { variables, cache: CACHE_DEFAULT })
       .then(unwrapStorefront),
     weaverse.loadPage({ type: "PRODUCT", handle }),
     getJudgeMeProductReviews({ context, handle }),
   ]);
   ```

2. **Component Structure**:
   - `/app/sections/` - Weaverse visual builder sections with schema exports and optional loaders
   - `/app/components/` - Reusable UI components organized by feature (cart/, product/, layout/, customer/)
   - Each Weaverse section must export: default component + schema + optional loader

3. **Data Fetching**:
   - GraphQL fragments in `/app/graphql/fragments.ts`
   - Complete queries in `/app/graphql/queries.ts`
   - Route loaders handle all data fetching server-side
   - Documents are written with `gql()` from `@shopify/hydrogen` (fragments compose via its second argument, never `${}` interpolation). Customer Account documents use `gql` from `@shopify/hydrogen/customer-account`.
   - `storefront.graphql(doc, { variables, cache })` returns `{ data, errors }`; unwrap with `unwrapStorefront` (`~/utils/storefront`) to throw on errors like classic `storefront.query` did.
   - Every query passes an explicit `cache` (`CACHE_DEFAULT`, `CACHE_SHORT`, `CACHE_LONG`, `CACHE_NONE` from `~/utils/cache`); there is no implicit default.
   - Don't pass `country`/`language` in `variables`: the client injects them from the request context into `$country`/`$language` (Shopify's provider language, e.g. `ZH_TW`).
   - Use `routeHeaders` for consistent cache control

4. **Styling**:
   - Tailwind CSS v4 with custom utilities
   - class-variance-authority (cva) for component variants
   - Use the `cn()` utility from `/app/utils/cn.ts` for class merging
   - Oxfmt sorts Tailwind classes in `clsx`, `cva`, and `cn` functions

5. **Type Safety**:
   - GraphQL result types are inferred from `gql()` documents by `@shopify/hydrogen/ts-plugin` (no codegen): `type XQuery = StorefrontApi.ResultOf<typeof X_QUERY>`, exported next to the document. Shared fragment types live in `app/graphql/fragments.ts`.
   - `npm run typecheck` runs `react-router typegen`, `tsc` and `hydrogen gql check --fail-on-warn` (invalid or deprecated fields fail it).
   - Path alias `~/` maps to `/app/` directory

### Important Integrations

- **Weaverse**: Visual page builder - sections must be registered in `/app/weaverse/components.ts`
- **Collection filters and sort**: `CollectionBrowseProvider` (`app/components/product-grid/collection-browse.tsx`) owns the URL, the history entries (the first change adds one, later ones replace it) and Shopify's `shopify:collection:view`/`shopify:collection:update` events. Change filters through `useCollectionActions()`; a plain link to a filtered URL sends no update event. `CollectionView` only publishes `collection_viewed` to the analytics bus
- **Shopify chat (Inbox)**: `<ShopifyScripts inbox>` and `<shopify-chat>` (`app/components/shopify-inbox.tsx`), off until the merchant turns on "Enable Shopify chat" in the theme settings. Render `ShopifyInboxOverlayGuard` in every new dialog or drawer so the chat can't cover it. See [`.weaverse/docs/shopify-inbox.md`](.weaverse/docs/shopify-inbox.md)
- **Judge.me**: Product reviews integration via utilities in `/app/utils/judgeme.ts`
- **Combined Listings**: Option values that belong to another product of a listing link to that product (`app/components/product/product-option-values.tsx`); filtering and grouping listings is a docs cookbook, not built in
- **Customer Accounts**: New Shopify Customer Account API support (OAuth-based)
- **Radix UI**: For accessible UI primitives (accordion, dialog, dropdown, etc.)
- **Swiper**: For carousel/slideshow functionality
- **Zustand**: For lightweight state management

### Weaverse Section Development

1. **Creating a New Section**:
  ```typescript
  // app/sections/my-section/index.tsx
  import { createSchema, type WeaverseComponentProps } from '@weaverse/hydrogen/react-router';
  import { elementAttributes } from '~/utils/element-attributes';

  interface MyProps extends WeaverseComponentProps {
    heading: string;
    ref?: React.Ref<HTMLDivElement>;
  }

  const MySection = ({ heading, children, ...rest }: MyProps) => (
    <div {...elementAttributes(rest)}>
      <h2>{heading}</h2>
      {children}
    </div>
  );

  export default MySection;

  export const schema = createSchema({
    type: 'my-section',
    title: 'My Section',
    settings: [/* ... */]
  });

  // Optional loader for server-side data fetching
  export const loader = async ({ weaverse, data }) => {
    // Fetch data
  };
  ```

2. **Register in `/app/weaverse/components.ts`**:
   ```typescript
   import * as MySection from "~/sections/my-section";
   export const components = [
     // ... existing components
     MySection,
   ];
   ```

### Customer Account Local Development

See [`.weaverse/docs/customer-account-local-dev.md`](.weaverse/docs/customer-account-local-dev.md) for the full guide on running locally with Customer Account API support (`npm run dev:https`).

### Environment Configuration

Required environment variables are defined in `env.d.ts` (`Env`) and listed in `.env.example`. Oxygen injects `PRIVATE_STOREFRONT_API_TOKEN` for a linked storefront; without it the public token is used.

### Vite+ Static Checks

Use the Vite+ version pinned in `package.json` for Oxlint and Oxfmt static checks:
- Double quotes for strings
- Semicolons always
- Trailing commas
- Sorted Tailwind classes in `clsx`, `cva`, and `cn` functions
- `npm run typecheck` remains the explicit TypeScript gate
- Linux CI uses `npm run typecheck:ci` with exactly pinned `tsrs`. Keep `npm run typecheck` and `typescript` for other platforms and framework/tool JS APIs: this TS7 compiler is not a global TypeScript replacement. Recheck Linux diagnostics and source coverage before changing the pin ([Weaverse/pilot#200](https://github.com/Weaverse/pilot/issues/200)).
- SonarJS cognitive complexity runs through Oxlint with error max 50

## Code Conventions

### Critical Rules (Always Check)

- Use `cn()` utility for dynamic classes, never template strings
- Use function declarations `function foo()` not arrow expressions (exception: route `meta`/`loader`/`action` exports follow React Router conventions)
- Named exports only, no default exports (exceptions: Route components, Weaverse sections, and Weaverse-registered components)
- No `useMemo` or `useCallback` (React 19 compiler handles it)

### File Organization

- Co-locate related files (component, styles, types, utils)
- No barrel exports (index.ts re-export files)
- Use kebab-case for filenames: `product-card.tsx`

### Naming

- Components: PascalCase (`ProductCard`)
- Files: kebab-case (`product-card.tsx`)
- Functions: camelCase (`getProduct`)
- Constants: UPPER_SNAKE_CASE (`REVIEWS_PER_PAGE`)
- Types: PascalCase (`Product`, `Cart`)

### Styling

- Use Tailwind CSS
- Use `cn()` from `~/utils/cn` for conditional classes (No string templates)
- Use `cva` for building component class variants, not objects or arrays

## Common Pitfalls to Avoid

1. **GraphQL**: Run `npm run typecheck` after modifying GraphQL documents; it validates them against the bundled Storefront/Customer Account schemas
2. **Route Registration**: New routes must be added to `/app/routes.ts` (not file-based routing anymore)
3. **Weaverse Registration**: New sections must be registered in `/app/weaverse/components.ts`
4. **Route Caching**: Use `routeHeaders` export for consistent cache control
5. **Customer Account Queries**: Run them through `context.customerAccount.graphql(doc, { variables })`, which attaches the customer's token and redirects to login when signed out
6. **Parallel Loading**: Always use `Promise.all()` for multiple data fetches in loaders
7. **Type Safety**: Avoid `any` type when possible, use `unknown` if escape hatch needed, properly type all Weaverse section props
8. **Package Manager**: Use npm (not pnpm) - the project is configured for npm package management

## Weaverse Component Development Guide

> Build Shopify Hydrogen storefronts with Weaverse visual page builder.
> Docs: https://docs.weaverse.io | GitHub: https://github.com/Weaverse/pilot

**This section covers the most common patterns inline.** For the full reference (including advanced features, migration guides, and copy-paste examples), see the `weaverse-hydrogen` skill in the [Shopify Hydrogen Skills pack](https://github.com/Weaverse/shopify-hydrogen-skills) (install with `npx skills add Weaverse/shopify-hydrogen-skills`). The older `Weaverse/skills` repository is archived.

```
skills/weaverse-hydrogen/references/01-project-structure.md          — Project structure & file anatomy
skills/weaverse-hydrogen/references/02-creating-components.md        — Component creation & registration
skills/weaverse-hydrogen/references/03-component-schema.md           — createSchema(), settings, childTypes, presets
skills/weaverse-hydrogen/references/04-input-settings.md             — All input types & configurations
skills/weaverse-hydrogen/references/05-data-fetching.md              — Loaders, Storefront API, caching
skills/weaverse-hydrogen/references/06-styling-theming.md            — Tailwind, theme settings, CVA, CSS variables
skills/weaverse-hydrogen/references/07-react-router-7.md             — React Router v7 conventions
skills/weaverse-hydrogen/references/08-hydrogen-fundamentals.md      — Hydrogen framework essentials
skills/weaverse-hydrogen/references/09-deployment.md                 — Oxygen, Docker, env vars
skills/weaverse-hydrogen/references/10-weaverse-api.md               — All hooks & WeaverseClient API
skills/weaverse-hydrogen/references/11-advanced-features.md          — Localization, data connectors, CSP
skills/weaverse-hydrogen/references/12-pilot-theme.md                — Pilot-specific patterns & conventions
skills/weaverse-hydrogen/references/13-migration-v5.md               — Remix → React Router v7 migration
skills/weaverse-hydrogen/references/14-sdk-caching-and-diagnostics.md — SDK caching & diagnostics
```

The pack also has `hydrogen-cookbooks`, `hydrogen-upgrades` and `theme-update` skills. Pilot's own copies of the cookbooks and upgrade guides live in `.guides/` and track this theme's code.

> **Tip for agents:** If anything below is insufficient, fetch the relevant file directly from:
> `https://raw.githubusercontent.com/Weaverse/shopify-hydrogen-skills/main/skills/weaverse-hydrogen/references/<filename>`
>
> Until [Weaverse/shopify-hydrogen-skills#8](https://github.com/Weaverse/shopify-hydrogen-skills/issues/8) lands, the pack may still describe classic Hydrogen and `@weaverse/hydrogen` 5 APIs. Where it disagrees with this file or the code, this file and the code win.

### Component Anatomy

Every Weaverse section has up to 3 exports from `app/sections/<name>/index.tsx`:

```tsx
// 1. Default export — React component
function MySection(props: MySectionProps) { ... }
export default MySection;

// 2. Schema export — editor configuration
export let schema = createSchema({ ... });

// 3. Loader export (optional) — server-side data fetching
export let loader = async (args: WeaverseComponentLoaderArgs<DataType>) => { ... };
```

**Key rules:**
- **Spread `{...elementAttributes(rest)}`** (`~/utils/element-attributes`) on the root element: it carries what Studio needs to select, outline and reorder the item (`ref`, `data-wv-*`, `id`/`elementId`, `aria-*`) and keeps the merchant's settings out of the HTML. A `<Section {...rest}>` root does this itself. `tests/unit/studio-attributes.test.ts` checks every registered component
- **Placeholders only**: images in presets and defaults come from `IMAGES_PLACEHOLDERS`, and a section with nothing selected renders placeholders (`~/utils/placeholder`), never the store's own products or another image. Placeholder products and people render in Studio only
- **Merchant HTML goes through `<Prose html={...}>`** (`~/components/prose`), never `dangerouslySetInnerHTML`: it keeps links in the shopper's market and opens them without a page reload. Pass `unstyled` for short text the section styles itself
- **Render `{children}`** if the component accepts child components
- **`type` must be unique**, use kebab-case (e.g., `hero-banner`)
- **React 19**: use `ref` prop directly — `forwardRef` is deprecated
- **Register** every new section in `app/weaverse/components.ts` using `import * as MySection from '~/sections/my-section'`

### Minimal Section Example

```tsx
import { createSchema, type WeaverseComponentProps } from '@weaverse/hydrogen/react-router';
import { elementAttributes } from '~/utils/element-attributes';

interface BannerProps extends WeaverseComponentProps {
  heading: string;
  description: string;
}

function Banner({ heading, description, children, ...rest }: BannerProps) {
  return (
    <section {...elementAttributes(rest)} className="py-16 px-4 text-center">
      <h2 className="text-3xl font-bold">{heading}</h2>
      <p className="mt-4 text-lg text-gray-600">{description}</p>
      {children}
    </section>
  );
}
export default Banner;

export let schema = createSchema({
  type: 'banner',
  title: 'Banner',
  settings: [
    {
      group: 'Content',
      inputs: [
        { type: 'text', name: 'heading', label: 'Heading', defaultValue: 'Hello World' },
        { type: 'textarea', name: 'description', label: 'Description' },
      ],
    },
  ],
  presets: { heading: 'Hello World' },
});
```

### Component Registration (`app/weaverse/components.ts`)

```tsx
// MUST use namespace imports — NOT default imports
import * as MySection from '~/sections/my-section';
import * as HeroBanner from '~/sections/hero-banner';

export let components: WeaverseComponent[] = [
  HeroBanner,
  MySection,
  // ...
];
```

### Schema Quick Reference

```tsx
export let schema = createSchema({
  type: 'my-component',        // Unique kebab-case ID
  title: 'My Component',       // Studio display name
  limit: 1,                    // Max instances per page (optional)
  // Restrict to page types (optional). `enabledOn.pages` is deprecated.
  // Page types: INDEX | PRODUCT | ALL_PRODUCTS | COLLECTION |
  //             COLLECTION_LIST | PAGE | BLOG | ARTICLE | CUSTOM
  enabled: ({ page }) => page.type === 'PRODUCT' || page.type === 'COLLECTION',
  settings: [
    {
      group: 'Content',
      inputs: [
        { type: 'text',         name: 'heading',     label: 'Heading', defaultValue: 'Title' },
        { type: 'richtext',     name: 'body',        label: 'Body' },
        { type: 'image',        name: 'image',       label: 'Image' },
        { type: 'switch',       name: 'fullWidth',   label: 'Full Width', defaultValue: false },
        { type: 'range',        name: 'gap',         label: 'Gap',
          configs: { min: 0, max: 40, step: 4, unit: 'px' }, defaultValue: 16 },
        { type: 'select',       name: 'layout',      label: 'Layout',
          configs: { options: [{ value: 'grid', label: 'Grid' }, { value: 'list', label: 'List' }] },
          defaultValue: 'grid' },
        { type: 'color',        name: 'bgColor',     label: 'Background' },
      ],
    },
  ],
  childTypes: ['product-card'],  // Allowed child component types
  presets: {
    heading: 'Title',
    children: [{ type: 'product-card' }, { type: 'product-card' }],
  },
});
```

**Note:** `inspector` is deprecated — always use `settings`.

### Input Types

| Type | Returns | Use For |
|------|---------|---------|
| `text` | `string` | Single-line text |
| `textarea` | `string` | Multi-line text |
| `richtext` | `string` (HTML) | Rich text |
| `url` | `string` | URLs/links |
| `image` | `WeaverseImage` | Image picker |
| `video` | `WeaverseVideo` | Video picker |
| `color` | `string` (#hex) | Color picker |
| `range` | `number` | Slider |
| `switch` | `boolean` | Toggle |
| `select` | `string` | Dropdown |
| `toggle-group` | `string` | Button group |
| `datepicker` | `number` (timestamp) | Date/time |
| `product` | Shopify product | Product picker |
| `collection` | Shopify collection | Collection picker |
| `product-list` | `product[]` | Multi-product picker |
| `collection-list` | `collection[]` | Multi-collection picker |
| `metaobject` | Shopify metaobject | Metaobject picker |

### Data Fetching with Loaders

```tsx
import type { WeaverseComponentLoaderArgs, WeaverseComponentProps } from '@weaverse/hydrogen/react-router';

type MyData = { collectionHandle: string };

export let loader = async ({ weaverse, data }: WeaverseComponentLoaderArgs<MyData>) => {
  let { storefront } = weaverse;
  return unwrapStorefront(
    await storefront.graphql(COLLECTION_QUERY, {
      variables: { handle: data.collectionHandle },
      cache: CACHE_DEFAULT,
    }),
  );
};

// Derive props type from loader return
type Props = WeaverseComponentProps<Awaited<ReturnType<typeof loader>>> & MyData;

function MyComponent({ loaderData, collectionHandle, ...rest }: Props) {
  let collection = loaderData?.collection;
  return <section {...elementAttributes(rest)}>{collection?.title}</section>;
}
export default MyComponent;
```

**Key patterns:**
- `weaverse.storefront.graphql()` — Shopify Storefront API (pass an explicit `cache`)
- `weaverse.fetchWithCache(url, options)` — External APIs with caching
- Add `shouldRevalidate: true` on schema inputs that affect the loader

### Weaverse API Reference

| API | Purpose |
|-----|---------|
| `createSchema()` | Define component schema |
| `WeaverseClient` | Server-side client (created in `app/.server/context.ts`) |
| `weaverse.loadPage({ type, handle })` | Load page data in route loaders |
| `weaverse.loadThemeSettings()` | Load global theme settings |
| `weaverse.fetchWithCache(url)` | Cached external API fetching |
| `withWeaverse(App)` | HOC wrapping root `App` in `root.tsx` |
| `useThemeSettings()` | Access global theme settings in components |
| `useWeaverse()` | Access global Weaverse instance |
| `useItemInstance()` | Access a specific component instance |
| `useParentInstance()` | Access parent component instance |

### Theme Settings Pattern

```tsx
// app/weaverse/style.tsx
import { useThemeSettings } from '@weaverse/hydrogen/react-router';

export function GlobalStyle() {
  let settings = useThemeSettings();
  if (!settings) return null;
  return (
    <style dangerouslySetInnerHTML={{ __html: `
      :root {
        --color-primary: ${settings.colorPrimary};
        --body-base-size: ${settings.bodyBaseSize}px;
      }
    `}} />
  );
}
```

### Route Loader Pattern

```tsx
export async function loader({ context, params }: LoaderFunctionArgs) {
  const { storefront, weaverse } = context;

  const [shopifyData, weaverseData] = await Promise.all([
    storefront
      .graphql(PRODUCT_QUERY, {
        variables: { handle: params.productHandle },
        cache: CACHE_DEFAULT,
      })
      .then(unwrapStorefront),
    weaverse.loadPage({ type: 'PRODUCT', handle: params.productHandle }),
  ]);

  if (!shopifyData.product) throw new Response('Not found', { status: 404 });

  return data({ shopifyData, weaverseData });
}
```

### Common Mistakes to Avoid

| ❌ Wrong | ✅ Correct |
|---------|-----------|
| `import MySection from '~/sections/...'` | `import * as MySection from '~/sections/...'` |
| Using `inspector` in schema | Use `settings` |
| Missing `{...rest}` on root element, or spreading it on a plain element | `{...elementAttributes(rest)}`, or `<Section {...rest}>` |
| Skipping `{children}` for parent components | Render children |
| `forwardRef` in React 19 | Use `ref` prop directly |
| Import from `'react-router-dom'` | Import from `'react-router'` |
| Forgetting to register in `components.ts` | Always register new sections |
| Multiple `Promise` calls in loader | Use `Promise.all([...])` |
