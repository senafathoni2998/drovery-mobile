import {
  formatWireDate,
  formatWireTime,
  parseWireDate,
  parseWireTime,
  toLocalDateTime,
  toWireDate,
  toWireTime,
} from "@/features/delivery/utils/pickupDateTime";

// These helpers exist for one reason: the backend reads an unparseable pickup as
// "dispatch a drone now" (computeScheduledFor returns null -> immediate PENDING).
// So the wire shape is a correctness boundary, not a formatting preference.

describe("toWireDate", () => {
  it("emits YYYY-MM-DD", () => {
    expect(toWireDate(new Date(2026, 6, 30))).toBe("2026-07-30");
  });

  it("pads single-digit months and days", () => {
    expect(toWireDate(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("uses LOCAL calendar fields, not UTC", () => {
    // 2026-07-30 00:30 local. toISOString() would report the 29th anywhere east of
    // UTC, silently booking the wrong day for every user in Asia.
    const localMidnightish = new Date(2026, 6, 30, 0, 30);
    expect(toWireDate(localMidnightish)).toBe("2026-07-30");
  });
});

describe("toWireTime", () => {
  it("emits 24-hour HH:MM", () => {
    expect(toWireTime(9, 30)).toBe("09:30");
    expect(toWireTime(14, 5)).toBe("14:05");
    expect(toWireTime(0, 0)).toBe("00:00");
    expect(toWireTime(23, 59)).toBe("23:59");
  });
});

describe("parseWireDate", () => {
  it("parses a valid wire date to local midnight", () => {
    const d = parseWireDate("2026-07-30");
    expect(d?.getFullYear()).toBe(2026);
    expect(d?.getMonth()).toBe(6);
    expect(d?.getDate()).toBe(30);
  });

  it("rejects the legacy display format", () => {
    expect(parseWireDate("Jul 30, 2026")).toBeNull();
  });

  it("rejects a full ISO instant", () => {
    expect(parseWireDate("2026-07-30T09:30:00.000Z")).toBeNull();
  });

  it("rejects a date that does not exist rather than rolling it over", () => {
    // new Date(2026, 1, 31) silently becomes March 3rd.
    expect(parseWireDate("2026-02-31")).toBeNull();
  });

  it("rejects unpadded and empty values", () => {
    expect(parseWireDate("2026-7-30")).toBeNull();
    expect(parseWireDate("")).toBeNull();
  });
});

describe("parseWireTime", () => {
  it("parses 24-hour values", () => {
    expect(parseWireTime("09:30")).toEqual({ hours: 9, minutes: 30 });
    expect(parseWireTime("00:00")).toEqual({ hours: 0, minutes: 0 });
    expect(parseWireTime("23:59")).toEqual({ hours: 23, minutes: 59 });
  });

  it("rejects the legacy 12-hour format", () => {
    expect(parseWireTime("09:30 AM")).toBeNull();
    expect(parseWireTime("11:00 PM")).toBeNull();
  });

  it("rejects out-of-range clock values", () => {
    expect(parseWireTime("24:00")).toBeNull();
    expect(parseWireTime("09:60")).toBeNull();
    expect(parseWireTime("9:30")).toBeNull();
  });
});

describe("format* — display only", () => {
  it("renders a wire date for humans", () => {
    expect(formatWireDate("2026-07-30")).toBe("Jul 30, 2026");
  });

  it("renders a wire time for humans", () => {
    expect(formatWireTime("09:30")).toBe("09:30 AM");
    expect(formatWireTime("14:05")).toBe("02:05 PM");
    expect(formatWireTime("00:00")).toBe("12:00 AM");
    expect(formatWireTime("12:00")).toBe("12:00 PM");
  });

  it("passes unrecognized input through instead of inventing a value", () => {
    expect(formatWireDate("whatever")).toBe("whatever");
    expect(formatWireTime("")).toBe("");
  });
});

describe("round-trip", () => {
  it("survives wire -> display -> wire without drifting", () => {
    for (const wire of ["2026-01-01", "2026-07-30", "2026-12-31"]) {
      const parsed = parseWireDate(wire);
      expect(parsed).not.toBeNull();
      expect(toWireDate(parsed as Date)).toBe(wire);
    }
  });

  it("combines date + time into a local instant", () => {
    const dt = toLocalDateTime("2026-07-30", "09:30");
    expect(dt?.getHours()).toBe(9);
    expect(dt?.getMinutes()).toBe(30);
    expect(dt?.getDate()).toBe(30);
  });

  it("returns null if either half is malformed", () => {
    expect(toLocalDateTime("Jul 30, 2026", "09:30")).toBeNull();
    expect(toLocalDateTime("2026-07-30", "09:30 AM")).toBeNull();
  });
});
