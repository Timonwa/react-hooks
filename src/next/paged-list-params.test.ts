import { describe, expect, it } from "vitest";
import {
  buildPagedListQueryString,
  type ListParamOptions,
  PAGED_LIST_RESERVED_KEYS,
  type PagedListQueryMapper,
  parsePagedListParams,
  parsePagedListSearchParams,
} from "./server.js";

const parse = (query: string, options: ListParamOptions = {}) =>
  parsePagedListSearchParams(new URLSearchParams(query), options);

describe("parsePagedListSearchParams", () => {
  it("fills defaults for an empty URL, with no default sort", () => {
    expect(parse("")).toEqual({
      page: 1,
      limit: 10,
      sortBy: "",
      sortOrder: "desc",
      search: "",
      filters: {},
    });
  });

  it("reads a page number without needing a cursor", () => {
    expect(parse("page=4").page).toBe(4);
  });

  it.each(["page=0", "page=-2", "page=2.5", "page=abc"])(
    "falls back to page 1 on %s",
    (query) => {
      expect(parse(query).page).toBe(1);
    },
  );

  it("caps the limit at 100 by default", () => {
    expect(parse("limit=500").limit).toBe(100);
  });

  it("honors a configured default limit", () => {
    expect(parse("", { defaultLimit: 20 }).limit).toBe(20);
  });

  it("fills a filter's default and drops the no-filter value", () => {
    const options = { filterKeys: ["status"], filterDefaults: { status: "active" } };
    expect(parse("", options).filters).toEqual({ status: "active" });
    expect(parse("status=all", options).filters).toEqual({});
  });

  it("reads only the declared filter keys, so OAuth and panel params stay out", () => {
    const params = parse("status=active&code=abc&state=xyz&edit=usr_1&page=2", {
      filterKeys: ["status", "page"],
    });
    expect(params.filters).toEqual({ status: "active" });
  });
});

describe("parsePagedListParams", () => {
  it("accepts an awaitable searchParams prop", async () => {
    const params = await parsePagedListParams(
      Promise.resolve({ page: "3", role: "admin" }),
      {
        filterKeys: ["role"],
      },
    );
    expect(params).toMatchObject({ page: 3, filters: { role: "admin" } });
  });
});

describe("buildPagedListQueryString", () => {
  it("sends page and limit, with no sort unless one is set", () => {
    expect(buildPagedListQueryString(parse("page=2&search=ada"))).toBe(
      "page=2&limit=10&search=ada",
    );
  });

  it("sends the sort once one is set", () => {
    expect(buildPagedListQueryString(parse("sortBy=name&sortOrder=asc"))).toBe(
      "page=1&limit=10&sortBy=name&sortOrder=asc",
    );
  });

  it("writes only reserved keys by default, so none can clash with a filter", () => {
    const params = parse("page=2&limit=20&sortBy=name&sortOrder=asc&search=a");
    const keys = [...new URLSearchParams(buildPagedListQueryString(params)).keys()];
    expect(new Set(keys)).toEqual(new Set(PAGED_LIST_RESERVED_KEYS));
  });

  it("maps to the API's own names", () => {
    const toSkipTake: PagedListQueryMapper = (params) => ({
      skip: (params.page - 1) * params.limit,
      take: params.limit,
      search: params.search,
      ...params.filters,
    });
    const params = parse("page=3&limit=20&status=active", { filterKeys: ["status"] });
    expect(buildPagedListQueryString(params, toSkipTake)).toBe(
      "skip=40&take=20&status=active",
    );
  });
});
