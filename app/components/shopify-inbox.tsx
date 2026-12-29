import { colord } from "colord";
import { type CSSProperties, useEffect, useLayoutEffect } from "react";
import { Button } from "~/components/button";
import { Icon } from "~/components/icon";
import { cn } from "~/utils/cn";

/** The parts of Shopify's `<shopify-chat>` element that the theme uses. */
type ShopifyChatElement = HTMLElement & {
  readonly open: boolean;
  show: () => void;
};

type ShopifyInboxProps = {
  /** Background of Shopify's own chat button. */
  buttonColor?: string;
  /** Distance of Shopify's own chat button from the bottom of the page. */
  verticalPosition?: "lowest" | "higher" | "highest";
};

const CHAT_TAG = "shopify-chat";
/** The script tag that `<ShopifyScripts inbox>` renders. */
const CHAT_SCRIPT_ID = "shopify-inbox";
const HIDDEN_ATTRIBUTE = "data-shopify-inbox-hidden";

const BUTTON_OFFSETS = { lowest: "20px", higher: "80px", highest: "140px" };

// Each mounted overlay owns one token. The widget is shown again only after
// every owner releases its token, so nested/overlapping dialogs cannot reveal
// the launcher while another overlay is still open.
const hiddenRequests = new Set<symbol>();

const useHydrationSafeLayoutEffect =
  typeof document === "undefined" ? useEffect : useLayoutEffect;

/**
 * Shopify Inbox's chat. `<ShopifyScripts inbox>` in `app/root.tsx` loads the
 * code of this element, so render it only when that prop is on.
 *
 * The code can run before React hydrates and adds its own attributes to the
 * element, hence `suppressHydrationWarning`.
 */
export function ShopifyInbox({
  buttonColor,
  verticalPosition = "lowest",
}: ShopifyInboxProps) {
  // The browser doesn't run a script that React adds after the page has loaded,
  // which happens when the merchant turns the chat on in Studio's preview.
  // Importing a script that already ran does nothing.
  useEffect(() => {
    const script = document.querySelector<HTMLScriptElement>(
      `#${CHAT_SCRIPT_ID}`,
    );
    if (script) {
      import(/* @vite-ignore */ script.src).catch(() => undefined);
    }
  }, []);

  // Removing the color in Studio saves an empty string.
  const background = buttonColor || "#000000";

  return (
    <shopify-chat
      suppressHydrationWarning
      style={
        {
          "--chat-button-offset": BUTTON_OFFSETS[verticalPosition],
          "--chat-button-bg": background,
          "--chat-button-text": colord(background).isDark() ? "#fff" : "#000",
        } as CSSProperties
      }
    />
  );
}

function syncShopifyInboxVisibility() {
  if (typeof document === "undefined") {
    return;
  }

  document.documentElement.toggleAttribute(
    HIDDEN_ATTRIBUTE,
    hiddenRequests.size > 0,
  );
}

/**
 * Hides Shopify Inbox until the returned cleanup function is called.
 *
 * The request is reference-counted, so it is safe for nested or overlapping
 * overlays. CSS keyed by `HIDDEN_ATTRIBUTE` hides the chat, so it also works
 * when the chat is turned off or its code loads later.
 */
export function hideShopifyInbox(): () => void {
  if (typeof document === "undefined") {
    return () => undefined;
  }

  const request = Symbol("shopify-inbox-hidden");
  hiddenRequests.add(request);
  syncShopifyInboxVisibility();

  let released = false;
  return () => {
    if (released) {
      return;
    }
    released = true;
    hiddenRequests.delete(request);
    syncShopifyInboxVisibility();
  };
}

/**
 * Keeps Shopify Inbox hidden for the lifetime of an overlay's content.
 * Place this inside `Dialog.Content` so Radix Presence retains the guard until
 * the closing animation finishes. Renders no DOM.
 */
export function ShopifyInboxOverlayGuard() {
  useHydrationSafeLayoutEffect(() => hideShopifyInbox(), []);
  return null;
}

/**
 * Opens the Shopify Inbox chat from your own UI (e.g. a "Message us" button).
 * A click before the chat's code has loaded opens it once it has. Returns
 * `false` when the chat is turned off in the theme settings.
 */
export function openShopifyInbox(): boolean {
  if (typeof document === "undefined") {
    return false;
  }
  const chat = document.querySelector<ShopifyChatElement>(CHAT_TAG);
  if (!chat) {
    return false;
  }
  customElements.whenDefined(CHAT_TAG).then(() => {
    if (!chat.open) {
      chat.show();
    }
  });
  return true;
}

type ShopifyInboxLauncherProps = {
  position?: "bottom_left" | "bottom_right";
  /** Visible label. Omit to render an icon-only circular button. */
  label?: string;
};

/**
 * Theme-styled replacement for Shopify's chat button, which has few styling
 * options. `app/styles/app.css` hides Shopify's button while this one is on the
 * page, and hides this one while the chat is open: the chat has its own close
 * button.
 *
 * Mount this only alongside `<ShopifyInbox>`; it does nothing on its own.
 */
export function ShopifyInboxLauncher({
  position = "bottom_left",
  label,
}: ShopifyInboxLauncherProps) {
  return (
    <Button
      variant="primary"
      // `animate` wraps the button in ScrollReveal, which is wrong for a
      // permanently fixed launcher — it would fade in on scroll.
      animate={false}
      onClick={() => openShopifyInbox()}
      aria-label={label || "Chat with us"}
      className={cn(
        "shopify-inbox-launcher",
        "fixed bottom-5 z-9 gap-2 shadow-lg",
        "transition-transform hover:scale-105",
        label ? "px-5 py-3" : "p-4",
        position === "bottom_left" ? "left-5" : "right-5",
      )}
    >
      <Icon name="chat-teardrop-dots" className="size-6 shrink-0" />
      {label && <span className="font-semibold">{label}</span>}
    </Button>
  );
}
