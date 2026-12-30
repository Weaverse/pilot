# Shopify Inbox (Chat)

Pilot can show the [Shopify Inbox](https://apps.shopify.com/inbox) chat on every storefront page. Shoppers chat with the store's AI agent, which can hand the conversation to staff. Shopify hosts the agent and the conversations, so the theme needs no API key.

The chat is **off by default**.

## Setup

1. Install [Shopify Inbox](https://apps.shopify.com/inbox) and turn on its agent. The agent needs new customer accounts; it doesn't work with legacy ones.
2. To let signed-out shoppers chat with your staff, turn off **Require sign-in to chat with staff** in Inbox. They can chat with the agent either way.
3. In Weaverse Studio, open **Theme settings → Shopify chat (Inbox)**, turn on **Enable Shopify chat**, and publish.

Shopify's button also shows when the store's chat can't load, so check that the chat opens on the live storefront. On a password-protected store the chat window stays empty.

The chat window doesn't load in Weaverse Studio's preview and says "Chat isn't available right now". Shopify only lets it load on the storefront's own domain, so publish and test it on the live store.

The agent can show prices in another currency than the page, for example when a shopper in Vietnam browses the US market. What decides the currency isn't confirmed.

## Theme settings

| Setting | Applies to |
| --- | --- |
| Enable Shopify chat | Everything below |
| Use theme chat button | On by default: a button styled like the theme's primary button. Off: Shopify's own button. Both open the same chat |
| Theme button position, Theme button label | The theme's button. Without a label it shows only an icon |
| Vertical offset, Button color | Shopify's button, which sits at the bottom center |

Shopify has no supported option for its button's icon, text or horizontal position. The agent itself is set up in the Shopify admin.

While the sticky "Add to cart" bar is open on a product page, either button moves up above it.

## How it works

- `<ShopifyScripts inbox>` in [`app/root.tsx`](../../app/root.tsx) loads Shopify's code, and `ShopifyInbox` in [`app/components/shopify-inbox.tsx`](../../app/components/shopify-inbox.tsx) renders its `<shopify-chat>` element.
- The theme uses the element's `show()` method and `open` attribute, its `activator` part, and its `--shopify-chat-*` CSS variables. Shopify has no reference page for them yet, so check them when the chat changes.
- On market-prefixed pages the chat's requests to the store carry the market, such as `/__shopify/de-de/agent/...`, which many stores answer with a 404. [`app/.server/chat-proxy.ts`](../../app/.server/chat-proxy.ts) drops the market from them.
- [`app/weaverse/csp.ts`](../../app/weaverse/csp.ts) allows the chat window's origin.

## Opening the chat from a button

The **Contact us** section ([`app/sections/contact-us/`](../../app/sections/contact-us)) has a **Message us button** that opens the chat. To open it from your own component:

```tsx
import { openShopifyInbox } from "~/components/shopify-inbox";

<button type="button" onClick={openShopifyInbox}>
  Message us
</button>;
```

It returns `false` and does nothing when the chat is off.

## Hiding the chat during overlays

Drawers, popups and modals hide the chat so it can't cover them. For Radix dialogs, render `ShopifyInboxOverlayGuard` inside `Dialog.Content`:

```tsx
import * as Dialog from "@radix-ui/react-dialog";
import { ShopifyInboxOverlayGuard } from "~/components/shopify-inbox";

<Dialog.Content>
  <ShopifyInboxOverlayGuard />
  {/* Dialog content */}
</Dialog.Content>;
```

The chat shows again after the content unmounts, including after Radix's closing animation. Requests are counted, so closing one of several open dialogs doesn't show the chat while another is open.

For an overlay that stays mounted, such as a `forceMount` portal, return the cleanup function from an effect:

```tsx
import { useEffect } from "react";
import { hideShopifyInbox } from "~/components/shopify-inbox";

useEffect(() => {
  if (open) {
    return hideShopifyInbox();
  }
}, [open]);
```

## Upgrading from the previous chat

Versions up to v2026.12.29 loaded Shopify's older chat when `PUBLIC_SHOPIFY_INBOX_SHOP_ID` was set.

- Follow the [setup](#setup) above. The chat stays off until the theme setting is turned on.
- Remove `PUBLIC_SHOPIFY_INBOX_SHOP_ID` from your environment variables.
- The **Button style**, **Button icon** and **Button text** settings are gone, and **Position** now applies to the theme's button only.
- The root loader no longer returns `publicEnv`, and `app/utils/env.ts` is removed. Return the variables you need from the root loader if your theme used it.
