import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { mockObjectUrls } from "../_test-helpers.js";
import { useObjectUrl } from "../index.js";

const makeFile = (name: string) => new File(["x"], name, { type: "image/png" });

describe("useObjectUrl", () => {
  afterEach(cleanup);

  it("creates a URL for the blob and revokes it when the blob is cleared", () => {
    const revoked = mockObjectUrls();
    const { result, rerender } = renderHook(({ blob }) => useObjectUrl(blob), {
      initialProps: { blob: makeFile("a.png") as Blob | null },
    });
    expect(result.current).toBe("blob:0");

    rerender({ blob: null });
    expect(result.current).toBe(null);
    expect(revoked).toEqual(["blob:0"]);
  });

  it("returns null and creates nothing for a null blob", () => {
    mockObjectUrls();
    const { result } = renderHook(() => useObjectUrl(null));
    expect(result.current).toBe(null);
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it("swaps to a fresh URL when the blob changes, revoking the old one", () => {
    const revoked = mockObjectUrls();
    const { result, rerender } = renderHook(({ blob }) => useObjectUrl(blob), {
      initialProps: { blob: makeFile("a.png") as Blob | null },
    });
    expect(result.current).toBe("blob:0");

    rerender({ blob: makeFile("b.png") });
    expect(result.current).toBe("blob:1");
    expect(revoked).toEqual(["blob:0"]);
  });

  it("never renders the previous blob's URL for the new blob", () => {
    mockObjectUrls();
    const firstFile = makeFile("a.png");
    const secondFile = makeFile("b.png");
    const renders: { blob: Blob; url: string | null }[] = [];
    const { rerender } = renderHook(
      ({ blob }) => {
        const url = useObjectUrl(blob);
        renders.push({ blob, url });
        return url;
      },
      { initialProps: { blob: firstFile } },
    );
    rerender({ blob: secondFile });

    const secondFileUrls = renders.filter((render) => render.blob === secondFile);
    expect(secondFileUrls.map((render) => render.url)).not.toContain("blob:0");
    expect(secondFileUrls.at(-1)?.url).toBe("blob:1");
  });

  it("revokes the URL on unmount", () => {
    const revoked = mockObjectUrls();
    const file = makeFile("x.png");
    const { unmount } = renderHook(() => useObjectUrl(file));
    expect(revoked).toEqual([]);
    unmount();
    expect(revoked).toEqual(["blob:0"]);
  });
});
