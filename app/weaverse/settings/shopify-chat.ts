import type { InspectorGroup } from "@weaverse/hydrogen/react-router";

type ChatSettings = {
  shopifyChatEnabled: boolean;
  shopifyChatCustomButton: boolean;
};

/**
 * Shopify Inbox's chat, see `app/components/shopify-inbox.tsx`. Shopify's
 * `<shopify-chat>` shows its button even when the store's chat can't load, so
 * the merchant turns it on here.
 */
export const shopifyChatSettings = {
  group: "Shopify chat (Inbox)",
  inputs: [
    {
      type: "switch",
      label: "Enable Shopify chat",
      name: "shopifyChatEnabled",
      defaultValue: false,
      helpText:
        'Requires the Shopify Inbox app with its agent turned on. To let signed-out shoppers chat with your staff, turn off "Require sign-in to chat with staff" in Inbox. The chat only works on your live store, not in this preview: publish, then test it there. <a href="https://weaverse.io/docs/hydrogen-integrations/shopify-inbox" target="_blank" rel="noopener noreferrer">Setup guide</a>',
    },
    {
      type: "switch",
      label: "Use theme chat button",
      name: "shopifyChatCustomButton",
      defaultValue: true,
      helpText:
        "Styled like your theme's primary button. Turn off to use Shopify's own button. Both open the same Shopify chat.",
      condition: (theme: ChatSettings) => theme.shopifyChatEnabled === true,
    },
    {
      type: "select",
      label: "Theme button position",
      name: "shopifyChatPosition",
      configs: {
        options: [
          { value: "bottom_left", label: "Bottom left" },
          { value: "bottom_right", label: "Bottom right" },
        ],
      },
      defaultValue: "bottom_left",
      condition: (theme: ChatSettings) =>
        theme.shopifyChatEnabled === true &&
        theme.shopifyChatCustomButton === true,
    },
    {
      type: "text",
      label: "Theme button label",
      name: "shopifyChatCustomButtonLabel",
      defaultValue: "Ask anything",
      placeholder: "Ask anything",
      helpText:
        'Leave empty for an icon-only button. If only your staff answers, use a label such as "Chat with us".',
      condition: (theme: ChatSettings) =>
        theme.shopifyChatEnabled === true &&
        theme.shopifyChatCustomButton === true,
    },
    {
      type: "select",
      label: "Vertical offset",
      name: "shopifyChatVerticalPosition",
      configs: {
        options: [
          { value: "lowest", label: "Lowest" },
          { value: "higher", label: "Higher" },
          { value: "highest", label: "Highest" },
        ],
      },
      defaultValue: "lowest",
      condition: (theme: ChatSettings) =>
        theme.shopifyChatEnabled === true &&
        theme.shopifyChatCustomButton !== true,
    },
    {
      type: "color",
      label: "Button color",
      name: "shopifyChatColor",
      defaultValue: "#000000",
      condition: (theme: ChatSettings) =>
        theme.shopifyChatEnabled === true &&
        theme.shopifyChatCustomButton !== true,
    },
  ],
} as const satisfies InspectorGroup;
