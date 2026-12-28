import { describe, it, expect } from "vitest";
import { countdown, timeAgo } from "./format";

describe("countdown", () => {
  it("shows minutes for near deadlines", () => {
    expect(countdown(Date.now() + 30 * 60_000)).toBe("30m left");
  });
  it("shows hours and minutes", () => {
    expect(countdown(Date.now() + 5 * 3_600_000 + 20 * 60_000)).toBe("5h 20m left");
  });
  it("shows days for far deadlines", () => {
    expect(countdown(Date.now() + 50 * 3_600_000)).toBe("2d 2h left");
  });
  it("returns Expired for past deadlines", () => {
    expect(countdown(Date.now() - 1000)).toBe("Expired");
  });
});

describe("timeAgo", () => {
  it("handles recent timestamps", () => {
    expect(timeAgo(Date.now() - 30_000)).toBe("just now");
    expect(timeAgo(Date.now() - 5 * 60_000)).toBe("5m ago");
    expect(timeAgo(Date.now() - 3 * 3_600_000)).toBe("3h ago");
  });
});
