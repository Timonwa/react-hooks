import { describe, expect, it } from "vitest";
import {
  buildCursorListQueryString,
  CURSOR_LIST_RESERVED_KEYS,
  type ListParamOptions,
  parseCursorListParams,
  parseCursorListSearchParams,
} from "./server.js";

const parse = (query: string, options: ListParamOptions = {}) =>
  parseCursorListSearchParams(new URLSearchParams(query), options);

describe("parseCursorListSearchParams (cursor)", () => {
  it("fills defaults for an empty URL", () => {
    expect(parse("")).toEqual({
      limit: 10,
      sortBy: "createdAt",
      sortOrder: "desc",
      search: "",
      cursor: "",
      direction: "",
      page: 1,
      filters: {},
    });
  });

  it("reads the URL's dir param into direction", () => {
    expect(parse("cursor=abc&dir=back&page=3").direction).toBe("back");
  });

  it("honors config defaults", () => {
    const params = parse("", {
      defaultLimit: 25,
      defaultSortBy: "name",
      defaultSortOrder: "asc",
    });
    expect(params).toMatchObject({ limit: 25, sortBy: "name", sortOrder: "asc" });
  });

  it.each([
    ["limit=-5", 10],
    ["limit=0", 10],
    ["limit=abc", 10],
    ["limit=2.5", 10],
    ["limit=500", 50],
  ])("reads %s as a limit of %i", (query, limit) => {
    expect(parse(query).limit).toBe(limit);
  });

  it("caps the limit at the configured maximum", () => {
    expect(parse("limit=500", { maxLimit: 100 }).limit).toBe(100);
  });

  it("rejects an unknown sort order", () => {
    expect(parse("sortOrder=sideways").sortOrder).toBe("desc");
  });

  it.each(["forward", "back", "last"])("reads the %s cursor direction", (dir) => {
    expect(parse(`dir=${dir}&cursor=c1&page=3`)).toMatchObject({
      direction: dir,
      cursor: "c1",
      page: 3,
    });
  });

  it("rejects an unknown cursor direction", () => {
    expect(parse("dir=sideways&page=3")).toMatchObject({ direction: "", page: 1 });
  });

  it("only trusts page and total alongside a cursor direction", () => {
    expect(parse("page=3&total=40")).toMatchObject({ page: 1 });
    expect(parse("page=3&total=40")).not.toHaveProperty("total");
    expect(parse("dir=forward&page=3&total=40")).toMatchObject({ page: 3, total: 40 });
  });

  it.each(["total=-1", "total=", "total=abc", "total=2.5"])(
    "drops an unusable %s",
    (query) => {
      expect(parse(`dir=forward&page=3&${query}`)).not.toHaveProperty("total");
    },
  );

  it("fills a filter's default when the URL has none", () => {
    const options = { filterKeys: ["status"], filterDefaults: { status: "live" } };
    expect(parse("", options).filters).toEqual({ status: "live" });
    expect(parse("status=draft", options).filters).toEqual({ status: "draft" });
  });

  it("drops the no-filter value, so choosing all over a default sends nothing", () => {
    const options = { filterKeys: ["status"], filterDefaults: { status: "live" } };
    expect(parse("status=all", options).filters).toEqual({});
    expect(parse("status=any", { ...options, noFilterValue: "any" }).filters).toEqual({});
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

  it("sends a filter's default, so the API gets what the list shows", () => {
    const params = parse("", {
      filterKeys: ["status"],
      filterDefaults: { status: "live" },
    });
    expect(buildCursorListQueryString(params)).toContain("status=live");
  });

  it("writes no key a filter could claim besides the reserved ones", () => {
    const params = parse(
      "limit=20&sortBy=name&sortOrder=asc&search=a&cursor=c&dir=back&page=2&total=9",
    );
    const keys = [...new URLSearchParams(buildCursorListQueryString(params)).keys()];
    const reservedKeys: readonly string[] = CURSOR_LIST_RESERVED_KEYS;
    expect(keys.every((key) => reservedKeys.includes(key))).toBe(true);
    // `page` is display-only; the rest are what the parser reads.
    expect(new Set([...keys, "page"])).toEqual(new Set(CURSOR_LIST_RESERVED_KEYS));
  });
});
