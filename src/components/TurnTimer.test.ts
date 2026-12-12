import { describe, expect, it } from "vitest";
import { formatElapsed } from "./TurnTimer";

describe("the turn timer", () => {
  it("shows minutes and seconds, and hours once there are any", () => {
    expect(formatElapsed(0)).toBe("0:00");
    expect(formatElapsed(999)).toBe("0:00");
    expect(formatElapsed(9_000)).toBe("0:09");
    expect(formatElapsed(75_000)).toBe("1:15");
    expect(formatElapsed(59 * 60_000 + 59_000)).toBe("59:59");
    expect(formatElapsed(3_725_000)).toBe("1:02:05");
  });

  it("never goes below zero, if the clock is changed", () => {
    expect(formatElapsed(-5_000)).toBe("0:00");
  });
});
