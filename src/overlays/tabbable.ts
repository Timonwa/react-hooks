// What Tab can reach inside a container, for the modal focus trap; internal.

const TABBABLE_SELECTOR = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "summary",
  "iframe",
  "audio[controls]",
  "video[controls]",
  "[contenteditable]:not([contenteditable='false'])",
  "[tabindex]",
].join(", ");

// Whether the element is rendered, up to the container. checkVisibility() covers
// display:none ancestors, visibility and closed <details>; the walk below is
// the fallback for browsers (and jsdom) without it.
function isVisibleWithin(element: HTMLElement, container: HTMLElement): boolean {
  if (typeof element.checkVisibility === "function") {
    return element.checkVisibility({ visibilityProperty: true });
  }
  if (getComputedStyle(element).visibility === "hidden") return false;
  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    if (node.hidden || getComputedStyle(node).display === "none") return false;
    // A closed <details> shows only its own <summary>.
    if (node !== element && node instanceof HTMLDetailsElement && !node.open) {
      const summary = node.querySelector(":scope > summary");
      if (!summary?.contains(element)) return false;
    }
    if (node === container) break;
  }
  return true;
}

/** The elements Tab reaches inside `container`, in DOM order. */
export function getTabbableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR)).filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.closest("[inert]") &&
      isVisibleWithin(element, container),
  );
}
