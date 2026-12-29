/** `/api/cart` and Pilot's own cart routes below it, such as gift cards. */
const CART_PATH = /\/api\/cart(\/[\w-]+)?$/;
/** Hydrogen's own limit for a cart change. */
const CART_REQUEST_TIMEOUT_MS = 30_000;

function isCartChange(input: RequestInfo | URL, init?: RequestInit) {
  const request = input instanceof Request ? input : null;
  const method = init?.method ?? request?.method ?? "GET";
  if (method.toUpperCase() !== "POST") return false;
  const url = request?.url ?? String(input);
  return CART_PATH.test(url.split(/[?#]/)[0]);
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
 */
export function createCartRequestQueue(send: typeof fetch): typeof fetch {
  let previous: Promise<unknown> = Promise.resolve();

  return function queuedFetch(input, init) {
    if (!isCartChange(input, init)) return send(input, init);

    const signal = init?.signal;
    const request = previous.then(() => {
      signal?.throwIfAborted();
      return send(input, {
        ...init,
        signal: AbortSignal.timeout(CART_REQUEST_TIMEOUT_MS),
      });
    });
    previous = request.catch(() => {});

    return new Promise<Response>((resolve, reject) => {
      signal?.addEventListener("abort", () => reject(signal.reason), {
        once: true,
      });
      request.then(resolve, reject);
    });
  };
}
