import { describe, it, expect } from "vitest";
import {
  recordHref,
  closeRecordHref,
} from "../src/components/management/record-navigation";
import { driverOperationalState } from "../src/lib/driver-operational-state";
describe("record navigation", () => {
  it("preserves filters, sorting and list pagination while opening and closing details", () => {
    const params = {
      q: "a & b",
      page: "3",
      sort: "priceAsc",
      driverId: "driver-a",
      detail: "old",
      edit: "true",
      detailPage: "4",
    };
    const href = recordHref("/management/bookings", params, "new");
    const query = new URL(href, "http://localhost").searchParams;
    expect(query.get("page")).toBe("3");
    expect(query.get("q")).toBe("a & b");
    expect(query.get("driverId")).toBe("driver-a");
    expect(query.get("detail")).toBe("new");
    expect(query.has("edit")).toBe(false);
    expect(query.has("detailPage")).toBe(false);
    expect(closeRecordHref("/management/bookings", params)).toBe(
      "/management/bookings?q=a+%26+b&page=3&sort=priceAsc&driverId=driver-a",
    );
    expect(recordHref("/management/drivers", {}, "driver", true)).toBe(
      "/management/drivers?detail=driver&edit=true",
    );
  });
});
describe("driver availability presentation", () => {
  const ready = {
    active: true,
    approval: "APPROVED",
    availability: "AVAILABLE",
    rest: false,
    configured: false,
    working: false,
  };
  it("never displays inactive or unapproved accounts as available", () => {
    expect(driverOperationalState({ ...ready, active: false })).toBe(
      "inactive",
    );
    expect(driverOperationalState({ ...ready, approval: "PENDING" })).toBe(
      "PENDING",
    );
    expect(driverOperationalState({ ...ready, approval: "SUSPENDED" })).toBe(
      "SUSPENDED",
    );
  });
  it("distinguishes rest from stored operational availability without inventing a schedule", () => {
    expect(driverOperationalState(ready)).toBe("AVAILABLE");
    expect(driverOperationalState({ ...ready, availability: "BUSY" })).toBe(
      "BUSY",
    );
    expect(driverOperationalState({ ...ready, rest: true })).toBe("restDay");
    expect(driverOperationalState({ ...ready, configured: true })).toBe(
      "restDay",
    );
    expect(
      driverOperationalState({ ...ready, configured: true, working: true }),
    ).toBe("AVAILABLE");
  });
});
