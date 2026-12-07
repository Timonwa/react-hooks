import { afterEach, describe, expect, it, vi } from "vitest";
import { getErrorBoundaryDetail } from "./index.js";

const error = (message: string, digest?: string) =>
  Object.assign(new Error(message), digest ? { digest } : {});

describe("getErrorBoundaryDetail", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("shows the message in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(getErrorBoundaryDetail(error("  Boom  ", "abc123"))).toEqual({
      value: "Boom",
      isMessage: true,
    });
  });

  it("shows the digest in production, never the message", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(getErrorBoundaryDetail(error("secret path", "abc123"))).toEqual({
      value: "abc123",
      isMessage: false,
    });
  });

  it("falls back to the digest when the development message is blank or missing", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(getErrorBoundaryDetail(error("   ", "abc123")).value).toBe("abc123");
    const noMessage = { digest: "d1" } as unknown as Error & { digest?: string };
    expect(getErrorBoundaryDetail(noMessage)).toEqual({ value: "d1", isMessage: false });
  });

  it("has nothing to show when there's neither", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(getErrorBoundaryDetail(error("x"))).toEqual({
      value: undefined,
      isMessage: false,
    });
  });
});
