import { describe, it, expect } from "vitest";
import { distanceKm, isExpired, effectiveStatus } from "../../src/utils.js";
import { Timestamp } from "firebase-admin/firestore";

function ts(msFromNow: number) {
  return Timestamp.fromMillis(Date.now() + msFromNow);
}

describe("distanceKm", () => {
  it("computes ~known distance", () => {
    // Pune → Mumbai straight-line ≈ 120 km
    const d = distanceKm(18.5204, 73.8567, 19.076, 72.8777);
    expect(d).toBeGreaterThan(110);
    expect(d).toBeLessThan(135);
  });
  it("same point is 0", () => {
    expect(distanceKm(10, 10, 10, 10)).toBe(0);
  });
});

describe("isExpired / effectiveStatus", () => {
  const base = { status: "available" as const, pickupDeadline: ts(3_600_000) };

  it("available post with future deadline is not expired", () => {
    expect(isExpired(base)).toBe(false);
    expect(effectiveStatus(base)).toBe("available");
  });

  it("available post past deadline is expired even without a job", () => {
    const p = { status: "available" as const, pickupDeadline: ts(-1000) };
    expect(isExpired(p)).toBe(true);
    expect(effectiveStatus(p)).toBe("expired");
  });

  it("claimed post past deadline is also expired", () => {
    const p = { status: "claimed" as const, pickupDeadline: ts(-1000) };
    expect(effectiveStatus(p)).toBe("expired");
  });

  it("terminal states never expire", () => {
    for (const status of ["collected", "cancelled", "expired"] as const) {
      const p = { status, pickupDeadline: ts(-1000) };
      expect(effectiveStatus(p)).toBe(status);
    }
  });
});
