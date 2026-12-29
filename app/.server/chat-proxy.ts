import { delocalizePath } from "~/utils/locale";

/** What Shopify Inbox's chat requests from the store through Hydrogen's proxy. */
const CHAT_PROXY_PATH = /^\/__shopify(\/[^/]+\/(?:agent\/.+|cart\.json))$/;

/**
 * On a market-prefixed page the chat requests `/__shopify/de-de/agent/...`,
 * and Hydrogen forwards it to `/de-de/agent/...` on the store. The store
 * answers 404 unless it publishes that folder, and the chat window stays
 * empty. So the market prefix is dropped: the chat reads the shopper's language
 * from the page, and a cart with items keeps the currency of its own market.
 */
export function withoutMarketInChatPath(request: Request): Request {
  const url = new URL(request.url);
  const chatPath = CHAT_PROXY_PATH.exec(url.pathname)?.[1];
  if (!chatPath) {
    return request;
  }
  url.pathname = `/__shopify${delocalizePath(chatPath)}`;
  return new Request(url, request);
}
