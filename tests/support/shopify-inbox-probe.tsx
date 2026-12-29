import {
  hideShopifyInbox,
  openShopifyInbox,
  ShopifyInbox,
  ShopifyInboxLauncher,
} from "~/components/shopify-inbox";

/** Requests `/api/report`, which is how a test sees what happened. */
function report(params: Record<string, unknown>) {
  fetch(`/api/report?${new URLSearchParams(params as Record<string, string>)}`);
}

/** Stands in for Shopify's code, which defines the element when it loads. */
function loadChat() {
  customElements.define(
    "shopify-chat",
    class extends HTMLElement {
      open = false;
      show() {
        this.open = true;
        report({ event: "show" });
      }
    },
  );
}

function reportOverlays() {
  const isHidden = () =>
    document.documentElement.hasAttribute("data-shopify-inbox-hidden");
  const closeFirst = hideShopifyInbox();
  const closeSecond = hideShopifyInbox();
  const both = isHidden();
  closeFirst();
  closeFirst();
  const one = isHidden();
  closeSecond();
  report({ event: "overlays", both, one, none: isHidden() });
}

export function ChatProbe({ enabled }: { enabled: boolean }) {
  return (
    <>
      <button type="button" id="load" onClick={loadChat}>
        Load
      </button>
      <button
        type="button"
        id="message-us"
        onClick={() => report({ event: "click", opened: openShopifyInbox() })}
      >
        Message us
      </button>
      <button type="button" id="overlays" onClick={reportOverlays}>
        Overlays
      </button>
      {enabled && <ShopifyInbox />}
      {enabled && <ShopifyInboxLauncher label="Chat with us" />}
    </>
  );
}
