import { describe, expect, it } from "vitest";
import {
  formatSearchParamsQuery,
  getFirstSearchParam,
  parseCursorListParams,
} from "./server.js";

describe("getFirstSearchParam", () => {
  it.each([
    ["a single value", "a", "a"],
    ["a repeated key's first value", ["a", "b"], "a"],
    ["undefined for an empty list", [], undefined],
    ["undefined for a missing param", undefined, undefined],
  ])("returns %s", (_label, value, expected) => {
    expect(getFirstSearchParam(value)).toBe(expected);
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

  it("drops undefined values", () => {
    expect(formatSearchParamsQuery({ q: undefined, page: "2" })).toBe("?page=2");
    expect(formatSearchParamsQuery({ q: undefined })).toBe("");
  });

  it("returns an empty string with no params", () => {
    expect(formatSearchParamsQuery({})).toBe("");
  });

  it("encodes values so the query survives a redirect", () => {
    expect(formatSearchParamsQuery({ next: "/a b?c=1" })).toBe("?next=%2Fa+b%3Fc%3D1");
  });
});
