// Makes everything outside an open modal panel `inert`, so neither Tab nor a
// screen reader's virtual cursor reaches the page behind it; internal.

// How many open modals have made each element inert. It stays inert until the
// last of them closes, so stacked modals can each release only their own share.
const inertCounts = new Map<Element, number>();

/** Marks the panel's sibling roots inert; the returned function undoes it. */
export function makeOutsideInert(panel: HTMLElement): () => void {
  if (!panel.isConnected) return () => {};
  const madeInert: Element[] = [];
  // A modal opened over another may sit in a subtree the first made inert.
  const lifted: Element[] = [];

  for (
    let node: Element = panel;
    node !== document.body && node.parentElement;
    node = node.parentElement
  ) {
    if ((inertCounts.get(node) ?? 0) > 0) {
      node.removeAttribute("inert");
      lifted.push(node);
    }
    for (const sibling of node.parentElement.children) {
      if (sibling === node) continue;
      const count = inertCounts.get(sibling) ?? 0;
      // Inert in its own markup: not ours to set, so not ours to undo.
      if (count === 0 && sibling.hasAttribute("inert")) continue;
      inertCounts.set(sibling, count + 1);
      sibling.setAttribute("inert", "");
      madeInert.push(sibling);
    }
  }

  return () => {
    for (const element of madeInert) {
      const count = (inertCounts.get(element) ?? 1) - 1;
      if (count > 0) {
        inertCounts.set(element, count);
      } else {
        inertCounts.delete(element);
        element.removeAttribute("inert");
      }
    }
    for (const element of lifted) {
      if ((inertCounts.get(element) ?? 0) > 0) element.setAttribute("inert", "");
    }
  };
}
