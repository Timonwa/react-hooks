// Shared test fakes — imported by the colocated test files, never exported
// from any barrel and never built into dist. Globals go through vi.stubGlobal
// and spies through vi.spyOn, so a test file's afterEach can undo them all with
// vi.unstubAllGlobals() and vi.restoreAllMocks().
import { vi } from "vitest";

type MediaQueryListener = (event: { matches: boolean }) => void;

export function mockMatchMedia(initialMatches: boolean) {
  let matches = initialMatches;
  const listeners = new Set<MediaQueryListener>();
  const matchMedia = vi.fn((query: string) => ({
    get matches() {
      return matches;
    },
    media: query,
    addEventListener: (_type: string, listener: MediaQueryListener) =>
      listeners.add(listener),
    removeEventListener: (_type: string, listener: MediaQueryListener) =>
      listeners.delete(listener),
  }));
  vi.stubGlobal("matchMedia", matchMedia);
  return {
    listeners,
    matchMedia,
    /** Flip what the query reports and notify every subscribed listener. */
    setMatches(nextMatches: boolean) {
      matches = nextMatches;
      for (const listener of listeners) listener({ matches: nextMatches });
    },
  };
}

// jsdom has no URL.createObjectURL/revokeObjectURL; the object-URL hooks need
// deterministic, observable fakes. Created URLs count up from "blob:0"; the
// returned array records revocations in order.
export function mockObjectUrls() {
  const revoked: string[] = [];
  let counter = 0;
  URL.createObjectURL = vi.fn(() => `blob:${counter++}`);
  URL.revokeObjectURL = vi.fn((url: string) => {
    revoked.push(url);
  });
  return revoked;
}

// jsdom has no requestAnimationFrame; several hooks defer one frame through it.
export function stubImmediateRaf() {
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    callback(0);
    return 0;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {});
}

// Node's experimental localStorage global shadows jsdom's — stub a real one so
// the hooks exercise deterministic storage. Returns the stub for StorageEvents.
export function stubStorage(name: "localStorage" | "sessionStorage" = "localStorage") {
  const store = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return store.size;
    },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, String(value)),
    removeItem: (key: string) => void store.delete(key),
    clear: () => store.clear(),
  };
  vi.stubGlobal(name, storage);
  return storage;
}

// A "storage" event as another tab's write delivers it. jsdom's StorageEvent
// rejects a stub storageArea in its init dictionary, so it's set afterwards.
export function dispatchStorageEvent(key: string, storageArea: Storage) {
  const event = new StorageEvent("storage", { key });
  Object.defineProperty(event, "storageArea", { value: storageArea });
  window.dispatchEvent(event);
}

// The tab's visibility, switchable mid-test. `set` changes what the document
// reports; `change` also fires visibilitychange, as the browser does.
export function stubVisibility(initial: DocumentVisibilityState) {
  let state = initial;
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => state);
  return {
    set(nextState: DocumentVisibilityState) {
      state = nextState;
    },
    change(nextState: DocumentVisibilityState) {
      state = nextState;
      document.dispatchEvent(new Event("visibilitychange"));
    },
  };
}

// What React does when it mounts a ref'd element. React 18 types a ref's
// `current` as read-only, so the assignment goes through a widened view.
export function attachRef<T>(
  ref: { readonly current: T | null },
  element: T | null,
): void {
  (ref as { current: T | null }).current = element;
}
