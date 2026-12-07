import { describe, expect, it } from "vitest";
import { getFilterValues, getListPageRange, markSortableColumns } from "./server.js";

describe("getListPageRange", () => {
  it("places a page within the total", () => {
    expect(
      getListPageRange(
        { page: 2, direction: "forward", limit: 10 },
        { total: 41, pageCount: 5 },
      ),
    ).toEqual({ page: 2, from: 11, to: 20 });
  });

  it("works without a cursor direction, ending at the total", () => {
    expect(getListPageRange({ page: 3, limit: 20 }, { total: 45, pageCount: 3 })).toEqual(
      {
        page: 3,
        from: 41,
        to: 45,
      },
    );
  });

  it("resolves a last jump to the final page", () => {
    expect(
      getListPageRange(
        { page: 1, direction: "last", limit: 10 },
        { total: 41, pageCount: 5 },
      ),
    ).toEqual({ page: 5, from: 41, to: 41 });
  });

  it("clamps a page past the end", () => {
    expect(
      getListPageRange({ page: 9, limit: 20 }, { total: 45, pageCount: 3 })?.page,
    ).toBe(3);
  });

  it("is null for an empty list", () => {
    expect(
      getListPageRange({ page: 1, direction: "", limit: 10 }, { total: 0, pageCount: 0 }),
    ).toBeNull();
  });
});

describe("getFilterValues", () => {
  it("splits a multi-choice filter's values", () => {
    expect(getFilterValues({ status: "active,paused" }, "status")).toEqual([
      "active",
      "paused",
    ]);
  });

  it("is empty when the filter isn't set", () => {
    expect(getFilterValues({}, "status")).toEqual([]);
  });

  it("ignores blank values", () => {
    expect(getFilterValues({ status: "active,, ,paused," }, "status")).toEqual([
      "active",
      "paused",
    ]);
  });
});

describe("markSortableColumns", () => {
  it("marks only the columns the API can sort by, keeping each column's fields", () => {
    const columns = [
      { id: "name", header: "Name" },
      { id: "notes", header: "Notes" },
    ];
    expect(markSortableColumns(columns, ["name", "createdAt"])).toEqual([
      { id: "name", header: "Name", isSortable: true },
      { id: "notes", header: "Notes", isSortable: false },
    ]);
  });
});
