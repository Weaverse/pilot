import { expect, test } from "@playwright/test";
import { createCartRequestQueue } from "../../app/utils/cart-request-queue";

/** A `fetch` whose cart answers wait until the test releases them. */
function controlledFetch() {
  const sent: string[] = [];
  const release: (() => void)[] = [];
  const send = ((_input: RequestInfo | URL, init?: RequestInit) => {
    sent.push(String(init?.body ?? "read"));
    return new Promise<Response>((resolve) => {
      release.push(() => resolve(new Response("{}")));
    });
  }) as typeof fetch;
  return { sent, release, queued: createCartRequestQueue(send) };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const change = (body: string, signal?: AbortSignal) => ({
  method: "POST",
  body,
  signal,
});

test("quick quantity changes reach the server one by one, without the replaced ones", async () => {
  const { sent, release, queued } = controlledFetch();
  const second = new AbortController();
  const first = queued("/api/cart", change("2"));
  const replaced = queued("/api/cart", change("3", second.signal));
  second.abort();
  const last = queued("/api/cart", change("4"));

  await expect(replaced).rejects.toThrow();
  await settle();
  expect(sent).toEqual(["2"]);

  release[0]();
  await first;
  await settle();
  expect(sent).toEqual(["2", "4"]);
  release[1]();
  expect((await last).ok).toBe(true);
});

test("a change that was sent is waited for after the store aborts it", async () => {
  const { sent, release, queued } = controlledFetch();
  const controller = new AbortController();
  const first = queued("/api/cart", change("2", controller.signal));
  await settle();
  controller.abort();
  await expect(first).rejects.toThrow();

  const last = queued("/api/cart/gift-cards", change("gift"));
  await settle();
  expect(sent).toEqual(["2"]);
  release[0]();
  await settle();
  expect(sent).toEqual(["2", "gift"]);
  release[1]();
  await last;
});

test("a failed change doesn't block the next one", async () => {
  let calls = 0;
  const queued = createCartRequestQueue((async () => {
    calls += 1;
    if (calls === 1) throw new TypeError("offline");
    return new Response("{}");
  }) as typeof fetch);
  await expect(queued("/api/cart", change("2"))).rejects.toThrow("offline");
  expect((await queued("/api/cart", change("3"))).ok).toBe(true);
});

test("cart reads and other requests don't wait", async () => {
  const { sent, queued } = controlledFetch();
  queued("/api/cart", change("2"));
  queued("/api/cart");
  queued("/api/klaviyo", change("email"));
  await settle();
  expect(sent).toEqual(["read", "email", "2"]);
});
