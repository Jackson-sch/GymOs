import { describe, expect, it } from "vitest";
import {
  evaluateClassBookingEligibility,
  hasScheduleOverlap,
} from "@/lib/class-booking-rules";

const FUTURE_CLASS = new Date("2027-01-10T18:00:00Z");
const NOW = new Date("2027-01-10T12:00:00Z");

const VALID_MEMBERSHIP = {
  status: "ACTIVE",
  endDate: new Date("2027-02-01T00:00:00Z"),
  remainingSessions: null,
  plan: {
    allowedClasses: true,
    totalSessions: null,
  },
};

describe("evaluateClassBookingEligibility", () => {
  it("rejects classes that already started or are cancelled/completed", () => {
    expect(
      evaluateClassBookingEligibility({
        classStatus: "CANCELLED",
        classStartTime: FUTURE_CLASS,
        now: NOW,
        memberStatus: "ACTIVE",
        membership: VALID_MEMBERSHIP,
      })
    ).toMatchObject({ allowed: false });

    expect(
      evaluateClassBookingEligibility({
        classStatus: "SCHEDULED",
        classStartTime: new Date("2027-01-10T11:00:00Z"),
        now: NOW,
        memberStatus: "ACTIVE",
        membership: VALID_MEMBERSHIP,
      })
    ).toMatchObject({ allowed: false });
  });

  it("rejects expired or missing membership", () => {
    expect(
      evaluateClassBookingEligibility({
        classStatus: "SCHEDULED",
        classStartTime: FUTURE_CLASS,
        now: NOW,
        memberStatus: "ACTIVE",
        membership: null,
      })
    ).toMatchObject({ allowed: false });

    expect(
      evaluateClassBookingEligibility({
        classStatus: "SCHEDULED",
        classStartTime: FUTURE_CLASS,
        now: NOW,
        memberStatus: "ACTIVE",
        membership: {
          ...VALID_MEMBERSHIP,
          endDate: new Date("2027-01-09T00:00:00Z"),
        },
      })
    ).toMatchObject({ allowed: false });
  });

  it("rejects plans without group class access", () => {
    const decision = evaluateClassBookingEligibility({
      classStatus: "SCHEDULED",
      classStartTime: FUTURE_CLASS,
      now: NOW,
      memberStatus: "ACTIVE",
      membership: {
        ...VALID_MEMBERSHIP,
        plan: { allowedClasses: false, totalSessions: null },
      },
    });
    expect(decision.allowed).toBe(false);
    expect(decision.reason).toContain("clases grupales");
  });

  it("rejects session packs with zero remaining sessions", () => {
    const decision = evaluateClassBookingEligibility({
      classStatus: "SCHEDULED",
      classStartTime: FUTURE_CLASS,
      now: NOW,
      memberStatus: "ACTIVE",
      membership: {
        ...VALID_MEMBERSHIP,
        remainingSessions: 0,
        plan: { allowedClasses: true, totalSessions: 10 },
      },
    });
    expect(decision.allowed).toBe(false);
    expect(decision.reason).toContain("sesiones");
  });

  it("allows valid active member with class-enabled membership", () => {
    expect(
      evaluateClassBookingEligibility({
        classStatus: "SCHEDULED",
        classStartTime: FUTURE_CLASS,
        now: NOW,
        memberStatus: "ACTIVE",
        membership: VALID_MEMBERSHIP,
      })
    ).toEqual({ allowed: true });
  });
});

describe("hasScheduleOverlap", () => {
  it("detects overlapping and non-overlapping class ranges", () => {
    const aStart = new Date("2027-01-10T18:00:00Z");
    const aEnd = new Date("2027-01-10T19:00:00Z");

    expect(
      hasScheduleOverlap(
        aStart,
        aEnd,
        new Date("2027-01-10T18:30:00Z"),
        new Date("2027-01-10T19:30:00Z")
      )
    ).toBe(true);

    // Adjacent classes [18:00, 19:00) and [19:00, 20:00) do NOT overlap
    expect(
      hasScheduleOverlap(
        aStart,
        aEnd,
        new Date("2027-01-10T19:00:00Z"),
        new Date("2027-01-10T20:00:00Z")
      )
    ).toBe(false);
  });
});
