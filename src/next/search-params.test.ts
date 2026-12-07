import { describe, expect, it } from "vitest";
import {
  formatSearchParamsQuery,
  getFirstSearchParam,
  parseCursorListParams,
} from "./server.js";

describe("getFirstSearchParam", () => {
  it("keeps a single value, the first of a repeated key, and undefined", () => {
    expect(getFirstSearchParam("a")).toBe("a");
    expect(getFirstSearchParam(["a", "b"])).toBe("a");
    expect(getFirstSearchParam([])).toBeUndefined();
    expect(getFirstSearchParam(undefined)).toBeUndefined();
  });

  it("is what the server-side list parser uses for repeated keys", async () => {
    const params = await parseCursorListParams({ search: ["first", "second"] });
    expect(params.search).toBe("first");
  });
});

describe("formatSearchParamsQuery", () => {
  it("keeps every value of a repeated key, in order, and empty values", () => {
    expect(formatSearchParamsQuery({ tag: ["a", "b"], q: "", page: "2" })).toBe(
      "?tag=a&tag=b&q=&page=2",
    );
  });

  it("drops undefined values and returns an empty string when nothing is left", () => {
    expect(formatSearchParamsQuery({ q: undefined })).toBe("");
    expect(formatSearchParamsQuery({})).toBe("");
  });

  it("encodes values so the query survives a redirect", () => {
    expect(formatSearchParamsQuery({ next: "/a b?c=1" })).toBe("?next=%2Fa+b%3Fc%3D1");
  });
});
