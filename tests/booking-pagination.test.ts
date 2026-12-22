import { describe, it, expect } from "vitest";
import {
  bookingPages,
  bookingRange,
  MANAGEMENT_BOOKING_PAGE_SIZE,
} from "../src/lib/booking-pagination";
describe("management booking pagination", () => {
  it("uses exactly fifty and reports partial/empty ranges", () => {
    expect(MANAGEMENT_BOOKING_PAGE_SIZE).toBe(50);
    expect(bookingRange(1, 248)).toEqual({ from: 1, to: 50 });
    expect(bookingRange(5, 248)).toEqual({ from: 201, to: 248 });
    expect(bookingRange(1, 0)).toEqual({ from: 0, to: 0 });
  });
  it("keeps first/last and neighboring numbered links without generating every page", () => {
    expect(bookingPages(1, 3)).toEqual([1, 2, 3]);
    expect(bookingPages(500, 1000000)).toEqual([
      1, 498, 499, 500, 501, 502, 1000000,
    ]);
    expect(bookingPages(1, 1)).toEqual([1]);
  });
});
