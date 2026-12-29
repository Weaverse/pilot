import { type Ref, type RefCallback, useCallback } from "react";

/**
 * One ref callback that sets both refs, and keeps its identity between renders.
 *
 * `useCallback` is kept on purpose (exception to the no-useCallback rule): React
 * detaches and attaches a ref callback again whenever its identity changes, and
 * `useInView` (react-intersection-observer 11) starts a new observation on every
 * attach, whose first report renders the component again. With a new callback
 * per render that never ends: the page renders on every frame while idle.
 */
export function useMergedRefs<T>(
  first: Ref<T> | undefined,
  second: Ref<T> | undefined,
): RefCallback<T> {
  return useCallback(
    (node: T | null) => {
      for (const ref of [first, second]) {
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      }
    },
    [first, second],
  );
}
