import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useBeforeUnload } from "../index.js";

function unload() {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

describe("useBeforeUnload", () => {
  afterEach(cleanup);

  it("asks for confirmation only while enabled", () => {
    const { rerender } = renderHook(({ enabled }) => useBeforeUnload(enabled), {
      initialProps: { enabled: false },
    });
    expect(unload()).toBe(false);
    rerender({ enabled: true });
    expect(unload()).toBe(true);
    rerender({ enabled: false });
    expect(unload()).toBe(false);
  });

  it("stops asking on unmount", () => {
    const { unmount } = renderHook(() => useBeforeUnload(true));
    unmount();
    expect(unload()).toBe(false);
  });
});
