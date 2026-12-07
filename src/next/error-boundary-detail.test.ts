import { afterEach, describe, expect, it, vi } from "vitest";
import { getErrorBoundaryDetail } from "./index.js";

function buildServerError(message: string, digest: string) {
  return Object.assign(new Error(message), { digest });
}

describe("getErrorBoundaryDetail", () => {
  afterEach(() => vi.unstubAllEnvs());

  describe("in development", () => {
    it("shows a server error's message, trimmed, over its digest", () => {
      vi.stubEnv("NODE_ENV", "development");
      expect(getErrorBoundaryDetail(buildServerError("  Boom  ", "abc123"))).toEqual({
        kind: "message",
        text: "Boom",
      });
    });

    it("shows a client error's message, which has no digest", () => {
      vi.stubEnv("NODE_ENV", "development");
      expect(getErrorBoundaryDetail(new Error("Bad state"))).toEqual({
        kind: "message",
        text: "Bad state",
      });
    });

    it("falls back to the digest when the message is blank", () => {
      vi.stubEnv("NODE_ENV", "development");
      expect(getErrorBoundaryDetail(buildServerError("   ", "abc123"))).toEqual({
        kind: "digest",
        text: "abc123",
      });
    });

    it("shows a thrown string", () => {
      vi.stubEnv("NODE_ENV", "development");
      expect(getErrorBoundaryDetail("Not ready")).toEqual({
        kind: "message",
        text: "Not ready",
      });
    });

    it("shows a thrown non-Error object's string message", () => {
      vi.stubEnv("NODE_ENV", "development");
      expect(getErrorBoundaryDetail({ message: "Plain object" })).toEqual({
        kind: "message",
        text: "Plain object",
      });
    });
  });

  describe("in production", () => {
    it("shows a server error's digest, never its message", () => {
      vi.stubEnv("NODE_ENV", "production");
      expect(getErrorBoundaryDetail(buildServerError("secret path", "abc123"))).toEqual({
        kind: "digest",
        text: "abc123",
      });
    });

    it("shows nothing for a client error, which has a message but no digest", () => {
      vi.stubEnv("NODE_ENV", "production");
      expect(getErrorBoundaryDetail(new Error("token=abc"))).toEqual({ kind: "none" });
    });
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["a number", 42],
    ["an object with non-string fields", { message: 1, digest: {} }],
  ])("shows nothing, without throwing, for %s", (_label, thrown) => {
    vi.stubEnv("NODE_ENV", "development");
    expect(getErrorBoundaryDetail(thrown)).toEqual({ kind: "none" });
  });
});
