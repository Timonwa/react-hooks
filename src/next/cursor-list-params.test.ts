import { describe, expect, it } from "vitest";
import {
  buildCursorListQueryString,
  getListPageRange,
  parseCursorListParams,
  parseCursorListSearchParams,
} from "./server.js";

const parse = (query: string, config = {}) =>
  parseCursorListSearchParams(new URLSearchParams(query), config);

describe("parseCursorListSearchParams (cursor)", () => {
  it("fills defaults for an empty URL", () => {
    expect(parse("")).toEqual({
      limit: 10,
      sortBy: "createdAt",
      sortOrder: "desc",
      search: "",
      cursor: "",
      dir: "",
      page: 1,
      filters: {},
    });
  });

  it("honours config defaults", () => {
    const params = parse("", {
      defaultLimit: 25,
      defaultSortBy: "name",
      defaultSortOrder: "asc",
    });
    expect(params).toMatchObject({ limit: 25, sortBy: "name", sortOrder: "asc" });
  });

  it("falls back on a bad limit and caps a large one", () => {
    expect(parse("limit=-5").limit).toBe(10);
    expect(parse("limit=abc").limit).toBe(10);
    expect(parse("limit=500").limit).toBe(50);
    expect(parse("limit=500", { maxLimit: 100 }).limit).toBe(100);
  });

  it("rejects an unknown sort order or cursor direction", () => {
    expect(parse("sortOrder=sideways").sortOrder).toBe("desc");
    expect(parse("dir=sideways&page=3").dir).toBe("");
  });

  it("only trusts page and total alongside a cursor direction", () => {
    expect(parse("page=3&total=40")).toMatchObject({ page: 1 });
    expect(parse("page=3&total=40")).not.toHaveProperty("total");
    expect(parse("dir=forward&page=3&total=40")).toMatchObject({ page: 3, total: 40 });
    expect(parse("dir=forward&page=3&total=-1")).not.toHaveProperty("total");
  });

  it("reads only the declared filter keys, never reserved ones", () => {
    const params = parse("status=live&panel=edit&limit=20&city=", {
      filterKeys: ["status", "limit", "city"],
    });
    expect(params.filters).toEqual({ status: "live" });
  });
});

describe("parseCursorListParams", () => {
  it("accepts an awaitable searchParams prop and keeps a repeated key's first value", async () => {
    const params = await parseCursorListParams(
      Promise.resolve({ status: ["live", "draft"], search: "jazz", empty: undefined }),
      { filterKeys: ["status"] },
    );
    expect(params).toMatchObject({ search: "jazz", filters: { status: "live" } });
  });
});

describe("buildCursorListQueryString", () => {
  it("spells out defaults, drops empties and appends filters", () => {
    const params = parse("dir=forward&cursor=abc&page=2&total=41&status=live", {
      filterKeys: ["status"],
    });
    expect(buildCursorListQueryString(params)).toBe(
      "limit=10&sortBy=createdAt&sortOrder=desc&cursor=abc&dir=forward&total=41&status=live",
    );
  });
});

describe("getListPageRange", () => {
  it("places a page within the total", () => {
    expect(
      getListPageRange(
        { page: 2, dir: "forward", limit: 10 },
        { total: 41, totalPages: 5 },
      ),
    ).toEqual({ page: 2, from: 11, to: 20 });
  });

  it("resolves a last jump to the final page", () => {
    expect(
      getListPageRange({ page: 1, dir: "last", limit: 10 }, { total: 41, totalPages: 5 }),
    ).toEqual({ page: 5, from: 41, to: 41 });
  });

  it("is null for an empty list", () => {
    expect(
      getListPageRange({ page: 1, dir: "", limit: 10 }, { total: 0, totalPages: 0 }),
    ).toBeNull();
  });
});
