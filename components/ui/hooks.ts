import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";

export function useMedia(query: string, server = false) {
  return useSyncExternalStore(
    (notify) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", notify);
      return () => m.removeEventListener("change", notify);
    },
    () => window.matchMedia(query).matches,
    () => server,
  );
}

export const useIsDesktop = () => useMedia("(min-width: 1024px)", true);

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select, textarea, [contenteditable]:not([contenteditable="false"]), summary, [tabindex="0"]';
const openDialogs: symbol[] = [];

/** Focus handling shared by every drawer, sheet and pop-up. Only the top one reacts to keys. */
export function useDialog(ref: RefObject<HTMLElement | null>, onClose: () => void, trap = true) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const id = Symbol();
    openDialogs.push(id);
    const before = document.activeElement as HTMLElement | null;
    const node = ref.current;
    if (node && !node.contains(before)) (node.querySelector<HTMLElement>("[data-autofocus]") ?? node).focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (openDialogs.at(-1) !== id) return;
      if (e.key === "Escape") {
        close.current();
      } else if (trap && e.key === "Tab" && node) {
        const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
        if (!items.length) return;
        const edge = e.shiftKey ? items[0] : items[items.length - 1];
        if (document.activeElement === edge || !node.contains(document.activeElement) || (e.shiftKey && document.activeElement === node)) {
          e.preventDefault();
          (e.shiftKey ? items[items.length - 1] : items[0]).focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      openDialogs.splice(openDialogs.indexOf(id), 1);
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, [ref, trap]);
}
