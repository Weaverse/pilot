import { CART_BUYER_IDENTITY_PATH, CART_GIFT_CARDS_PATH } from "~/utils/cart";

const CART_CHANGE_PATHS = new Set([
  "/api/cart",
  CART_BUYER_IDENTITY_PATH,
  CART_GIFT_CARDS_PATH,
]);
/** Hydrogen's own limit for a cart change. */
const CART_REQUEST_TIMEOUT_MS = 30_000;
/**
 * The longest a change waits for the ones before it. Hydrogen's limit also
 * counts the wait, so a hanging request must not use up the next one's time.
 */
const MAX_WAIT_MS = 10_000;

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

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
 * When the page goes away, the waiting changes are sent at once, because they'd
 * be lost with the page.
 */
export function createCartRequestQueue(send: typeof fetch) {
  let previous: Promise<unknown> = Promise.resolve();
  let unsettled = 0;

  function queuedFetch(input: RequestInfo | URL, init?: RequestInit) {
    const sourceRequest = input instanceof Request ? input : null;
    const url = new URL(
      sourceRequest?.url ?? String(input),
      window.location.href,
    );
    if (!isCartChange(sourceRequest, url, init)) return send(input, init);

    const signal = init?.signal ?? sourceRequest?.signal;
    const response = waitForTurn(previous).then((leaving) => {
      signal?.throwIfAborted();
      return send(input, {
        ...init,
        keepalive: leaving,
        signal: AbortSignal.timeout(CART_REQUEST_TIMEOUT_MS),
      });
    });
    unsettled += 1;
    previous = response
      .catch(() => {})
      .then(() => {
        unsettled -= 1;
      });

    return new Promise<Response>((resolve, reject) => {
      signal?.addEventListener("abort", () => reject(signal.reason), {
        once: true,
      });
      response.then(resolve, reject);
    });
  }

  /** Resolves when the cart changes made so far are done, `null` if they are. */
  function whenSettled() {
    return unsettled > 0 ? Promise.race([previous, wait(MAX_WAIT_MS)]) : null;
  }

  return { fetch: queuedFetch as typeof fetch, whenSettled };
}

/** Resolves when a change may be sent, with `true` if the page is going away. */
function waitForTurn(previous: Promise<unknown>) {
  return new Promise<boolean>((resolve) => {
    // Only listens while a change waits: some browsers keep pages with a
    // `beforeunload` listener out of the back/forward cache. iOS Safari has no
    // reliable `beforeunload`, so `pagehide` is needed too.
    const listeners = new AbortController();
    function start(leaving: boolean) {
      listeners.abort();
      resolve(leaving);
    }
    for (const event of ["beforeunload", "pagehide"]) {
      window.addEventListener(event, () => start(true), {
        signal: listeners.signal,
      });
    }
    Promise.race([previous, wait(MAX_WAIT_MS)]).then(() => start(false));
  });
}
