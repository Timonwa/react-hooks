import { describe, expect, it } from "vitest";
import {
  buildPagedListQueryString,
  getListPageRange,
  type PagedListQueryMapper,
  parsePagedListParams,
  parsePagedListSearchParams,
} from "./server.js";

const parse = (query: string, config = {}) =>
  parsePagedListSearchParams(new URLSearchParams(query), config);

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

  it("falls back to page 1 on a bad page", () => {
    expect(parse("page=0").page).toBe(1);
    expect(parse("page=-2").page).toBe(1);
    expect(parse("page=2.5").page).toBe(1);
    expect(parse("page=abc").page).toBe(1);
  });

  it("caps the limit at 100 by default", () => {
    expect(parse("limit=500").limit).toBe(100);
    expect(parse("", { defaultLimit: 20 }).limit).toBe(20);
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
  it("sends page and limit, and sort only when set", () => {
    expect(buildPagedListQueryString(parse("page=2&search=ada"))).toBe(
      "page=2&limit=10&search=ada",
    );
    expect(buildPagedListQueryString(parse("sortBy=name&sortOrder=asc"))).toBe(
      "page=1&limit=10&sortBy=name&sortOrder=asc",
    );
  });

  it("maps to the API's own names", () => {
    const toSkipTake: PagedListQueryMapper = (p) => ({
      skip: (p.page - 1) * p.limit,
      take: p.limit,
      search: p.search,
      ...p.filters,
    });
    const params = parse("page=3&limit=20&status=active", { filterKeys: ["status"] });
    expect(buildPagedListQueryString(params, toSkipTake)).toBe(
      "skip=40&take=20&status=active",
    );
  });
});

describe("getListPageRange (paged)", () => {
  it("works without a cursor direction", () => {
    expect(
      getListPageRange({ page: 3, limit: 20 }, { total: 45, totalPages: 3 }),
    ).toEqual({
      page: 3,
      from: 41,
      to: 45,
    });
  });

  it("clamps a page past the end", () => {
    expect(
      getListPageRange({ page: 9, limit: 20 }, { total: 45, totalPages: 3 })?.page,
    ).toBe(3);
  });
});
