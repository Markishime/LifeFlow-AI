// useFitText.ts
import { useLayoutEffect, type RefObject } from "react";
/** Fits one line of type to the exact width of its parent, whatever the words are. The element is an inline-block with white-space: nowrap (or pre). */
export function useFitText(ref: RefObject<HTMLElement | null>, deps: unknown[] = [], options: { min?: number; max?: number } = {}) {
  const { min = 12, max = 2000 } = options;
  useLayoutEffect(() => {
    const el = ref.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;
    const fit = () => {
      el.style.fontSize = "100px";
      const natural = el.getBoundingClientRect().width; // width of the line at 100px
      if (!natural) return;
      el.style.fontSize = `${Math.max(min, Math.min(max, (100 * parent.clientWidth) / natural))}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(parent);
    document.fonts?.ready.then(fit);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, min, max]);
}
