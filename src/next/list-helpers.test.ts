import { describe, expect, it } from "vitest";
import { getFilterValues, withSortableColumns } from "./server.js";

describe("getFilterValues", () => {
  it("splits a multi-choice filter's values", () => {
    expect(getFilterValues({ status: "active,paused" }, "status")).toEqual([
      "active",
      "paused",
    ]);
  });

  it("is empty when the filter isn't set, and ignores blanks", () => {
    expect(getFilterValues({}, "status")).toEqual([]);
    expect(getFilterValues({ status: "active,, ,paused," }, "status")).toEqual([
      "active",
      "paused",
    ]);
  });
});

describe("withSortableColumns", () => {
  it("marks only the columns the API can sort by, keeping each column's fields", () => {
    const columns = [
      { id: "name", header: "Name" },
      { id: "notes", header: "Notes" },
    ];
    expect(withSortableColumns(columns, ["name", "createdAt"])).toEqual([
      { id: "name", header: "Name", sortable: true },
      { id: "notes", header: "Notes", sortable: false },
    ]);
  });
});
