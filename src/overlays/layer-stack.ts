// An ordered stack of open layers (dialogs, popovers), shared by the Escape
// stack and the modal focus trap; not exported publicly.
//
// Layers opened in separate commits stack in the order they opened. Layers
// opened in the same commit can't go by effect order, because React runs a
// child's effects before its parent's: a dialog and the popover inside it,
// opened together, would push the popover first and end up beneath it. So
// within one commit they stack by render order, which runs parents first.

let lastLayerOrder = 0;

/** A layer's render order. Take it once per hook with `useState(getNextLayerOrder)`. */
export function getNextLayerOrder(): number {
  lastLayerOrder += 1;
  return lastLayerOrder;
}

// The effects of one commit run synchronously, so every push before the next
// microtask counts as the same commit.
let commitIndex = 0;
let isCommitOpen = false;

function getCommitIndex(): number {
  if (!isCommitOpen) {
    isCommitOpen = true;
    commitIndex += 1;
    queueMicrotask(() => {
      isCommitOpen = false;
    });
  }
  return commitIndex;
}

type Layer<T> = { value: T; layerOrder: number; commitIndex: number };

export function createLayerStack<T>() {
  const layers: Layer<T>[] = [];

  return {
    /** Puts a layer on the stack in its place; the returned function takes it off. */
    push(value: T, layerOrder: number): () => void {
      const layer: Layer<T> = { value, layerOrder, commitIndex: getCommitIndex() };
      let index = layers.length;
      // Slide beneath layers from the same commit that rendered after this one.
      while (index > 0) {
        const below = layers[index - 1];
        if (!below || below.commitIndex !== layer.commitIndex) break;
        if (below.layerOrder < layer.layerOrder) break;
        index -= 1;
      }
      layers.splice(index, 0, layer);
      return () => {
        const position = layers.indexOf(layer);
        if (position !== -1) layers.splice(position, 1);
      };
    },
    top(): T | undefined {
      return layers.at(-1)?.value;
    },
    get size(): number {
      return layers.length;
    },
  };
}
