import { useState, useSyncExternalStore } from "react";

function subscribe() {
  return () => {};
}

/**
 * `false` for a component that came with the server's HTML, `true` for one
 * mounted later (a client navigation, the next page of a list). It never
 * changes while the component stays mounted.
 */
export function useIsClientMount() {
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [isClientMount] = useState(isClient);
  return isClientMount;
}
