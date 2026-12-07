import { cleanup, renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
// @ts-expect-error — @types/react-dom isn't a dependency; typed locally below.
import { renderToString as renderToStringUntyped } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { useIsClient } from "../index.js";

const renderToString = renderToStringUntyped as (node: ReactNode) => string;

function Probe() {
  return createElement("span", null, useIsClient() ? "client" : "server");
}

describe("useIsClient", () => {
  afterEach(cleanup);

  it("is false when rendered on the server", () => {
    expect(renderToString(createElement(Probe))).toContain("server");
  });

  it("is true once rendered in the browser", () => {
    const { result } = renderHook(() => useIsClient());
    expect(result.current).toBe(true);
  });
});
