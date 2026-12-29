import { CART_BUYER_IDENTITY_PATH, CART_GIFT_CARDS_PATH } from "~/utils/cart";

const CART_CHANGE_PATHS = new Set([
  "/api/cart",
  CART_BUYER_IDENTITY_PATH,
  CART_GIFT_CARDS_PATH,
]);
/** Hydrogen's own limit for a cart change. */
const CART_REQUEST_TIMEOUT_MS = 30_000;
/**
 * How long a change waits for the one sent before it. Hydrogen's limit also
 * counts the wait, so a hanging request must not use up the next one's time.
 */
const MAX_WAIT_MS = 10_000;

function isCartChange(request: Request | null, url: URL, init?: RequestInit) {
  const method = init?.method ?? request?.method ?? "GET";
  return (
    method.toUpperCase() === "POST" &&
    url.origin === window.location.origin &&
    CART_CHANGE_PATHS.has(url.pathname)
  );
}

/**
 * A `fetch` that sends one cart change at a time.
 *
 * Hydrogen's cart store sends a request per click and aborts the one it
 * replaces, but an aborted request still runs on the server. Several quick
 * clicks on "+" then reach Shopify in parallel, and the last one to finish
 * wins, which isn't always the last click: the page shows one quantity and
 * checkout charges another.
 *
 * Here a change waits for the one before it. A change that was replaced while
 * it waited is never sent, and one already sent is waited for even when the
 * store no longer needs its answer.
 *
 * Call `flush` when the page goes away: it sends the waiting changes at once,
 * because they'd be lost with the page.
 */
export function createCartRequestQueue(send: typeof fetch) {
  let previous: Promise<unknown> = Promise.resolve();
  const waiting = new Set<(leaving: boolean) => void>();

  function queuedFetch(input: RequestInfo | URL, init?: RequestInit) {
    const sourceRequest = input instanceof Request ? input : null;
    const url = new URL(
      sourceRequest?.url ?? String(input),
      window.location.href,
    );
    if (!isCartChange(sourceRequest, url, init)) return send(input, init);

    const signal = init?.signal ?? sourceRequest?.signal;
    const turn = new Promise<boolean>((start) => {
      waiting.add(start);
      previous.then(() => {
        waiting.delete(start);
        start(false);
      });
    });
    const response = turn.then((leaving) => {
      signal?.throwIfAborted();
      return send(input, {
        ...init,
        keepalive: leaving,
        signal: AbortSignal.timeout(CART_REQUEST_TIMEOUT_MS),
      });
    });
    previous = turn.then(() =>
      Promise.race([
        response.catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, MAX_WAIT_MS)),
      ]),
    );

    return new Promise<Response>((resolve, reject) => {
      signal?.addEventListener("abort", () => reject(signal.reason), {
        once: true,
      });
      response.then(resolve, reject);
    });
  }

  function flush() {
    for (const start of waiting) start(true);
    waiting.clear();
  }

  return { fetch: queuedFetch as typeof fetch, flush };
}
