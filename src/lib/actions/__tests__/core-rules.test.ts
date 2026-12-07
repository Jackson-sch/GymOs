import { describe, expect, it } from "vitest";
import { evaluateAccessRules, isHourWithinWindow } from "@/lib/access-control";
import { generateClassOccurrences, isLateCancellation } from "@/lib/class-recurrence";

const BASE_PLAN = {
  totalSessions: null as number | null,
  allowedBranchIds: [] as string[],
  accessStartHour: null as number | null,
  accessEndHour: null as number | null,
};

function makeMembership(overrides: Record<string, any> = {}) {
  return {
    status: "ACTIVE",
    endDate: new Date("2026-12-31T23:59:59Z"),
    remainingSessions: null,
    plan: { ...BASE_PLAN, ...(overrides.plan || {}) },
    ...overrides,
    ...(overrides.plan ? { plan: { ...BASE_PLAN, ...overrides.plan } } : {}),
  };
}

describe("access-control rules", () => {
  const now = new Date(2026, 5, 10, 14, 0, 0); // 14:00 local

  it("allows check-in when member and membership satisfy all constraints", () => {
    expect(
      evaluateAccessRules({
        memberStatus: "ACTIVE",
        membership: makeMembership(),
        now,
      })
    ).toEqual({ allowed: true });
  });

  it("denies inactive member, missing membership, frozen, and expired states", () => {
    expect(
      evaluateAccessRules({
        memberStatus: "SUSPENDED",
        membership: makeMembership(),
        now,
      })
    ).toMatchObject({ allowed: false, code: "MEMBER_INACTIVE" });

    expect(
      evaluateAccessRules({
        memberStatus: "ACTIVE",
        membership: null,
        now,
      })
    ).toMatchObject({ allowed: false, code: "NO_MEMBERSHIP" });

    expect(
      evaluateAccessRules({
        memberStatus: "ACTIVE",
        membership: makeMembership({ status: "FROZEN" }),
        now,
      })
    ).toMatchObject({ allowed: false, code: "MEMBERSHIP_FROZEN" });

    expect(
      evaluateAccessRules({
        memberStatus: "ACTIVE",
        membership: makeMembership({ endDate: new Date(2026, 5, 1) }),
        now,
      })
    ).toMatchObject({ allowed: false, code: "MEMBERSHIP_EXPIRED" });
  });

  it("denies access on unpaid debt when blockOnDebt is enabled", () => {
    expect(
      evaluateAccessRules({
        memberStatus: "ACTIVE",
        membership: makeMembership(),
        now,
        hasUnpaidDebt: true,
        blockOnDebt: true,
      })
    ).toMatchObject({ allowed: false, code: "UNPAID_DEBT" });

    expect(
      evaluateAccessRules({
        memberStatus: "ACTIVE",
        membership: makeMembership(),
        now,
        hasUnpaidDebt: true,
        blockOnDebt: false,
      })
    ).toEqual({ allowed: true });
  });

  it("enforces session packs, branch allowlist, access hours, and anti-passback", () => {
    expect(
      evaluateAccessRules({
        memberStatus: "ACTIVE",
        membership: makeMembership({
          remainingSessions: 0,
          plan: { totalSessions: 10 },
        }),
        now,
      })
    ).toMatchObject({ allowed: false, code: "NO_SESSIONS_LEFT" });

    expect(
      evaluateAccessRules({
        memberStatus: "ACTIVE",
        membership: makeMembership({
          plan: { allowedBranchIds: ["branch-norte"] },
        }),
        branchId: "branch-sur",
        now,
      })
    ).toMatchObject({ allowed: false, code: "BRANCH_NOT_ALLOWED" });

    expect(
      evaluateAccessRules({
        memberStatus: "ACTIVE",
        membership: makeMembership({
          plan: { accessStartHour: 6, accessEndHour: 12 },
        }),
        now, // 14:00
      })
    ).toMatchObject({ allowed: false, code: "OUTSIDE_ACCESS_HOURS" });

    expect(isHourWithinWindow(22, 20, 4)).toBe(true);
    expect(isHourWithinWindow(2, 20, 4)).toBe(true);
    expect(isHourWithinWindow(12, 20, 4)).toBe(false);

    expect(
      evaluateAccessRules({
        memberStatus: "ACTIVE",
        membership: makeMembership(),
        now,
        lastCheckInAt: new Date(now.getTime() - 4 * 60_000),
        antiPassbackMinutes: 10,
      })
    ).toMatchObject({ allowed: false, code: "ANTI_PASSBACK" });
  });
});

describe("class-recurrence helpers", () => {
  it("generates weekly occurrences when recurrenceDays is omitted", () => {
    const start = new Date(2026, 5, 8, 9, 30, 0);
    const occurrences = generateClassOccurrences({
      startTime: start,
      durationMins: 60,
      recurrenceWeeks: 3,
    });

    expect(occurrences).toHaveLength(3);
    expect(occurrences[0].startTime.getTime()).toBe(start.getTime());
    expect(occurrences[2].endTime.getTime() - occurrences[2].startTime.getTime()).toBe(
      60 * 60_000
    );
  });

  it("generates matching weekday occurrences when recurrenceDays is provided", () => {
    // 2026-06-08 is Monday (day 1). Select Mon (1) and Wed (3) for 2 weeks -> 4 sessions
    const monday = new Date(2026, 5, 8, 18, 0, 0);
    const occurrences = generateClassOccurrences({
      startTime: monday,
      durationMins: 45,
      recurrenceWeeks: 2,
      recurrenceDays: [1, 3],
    });

    expect(occurrences).toHaveLength(4);
    expect(occurrences.map((o) => o.startTime.getDay())).toEqual([1, 3, 1, 3]);
    expect(occurrences[0].total).toBe(4);
  });

  it("detects late cancellations inside the cutoff window", () => {
    const classStart = new Date(2026, 5, 10, 18, 0, 0);
    expect(isLateCancellation(classStart, new Date(2026, 5, 10, 16, 30, 0), 2)).toBe(
      true
    );
    expect(isLateCancellation(classStart, new Date(2026, 5, 10, 15, 0, 0), 2)).toBe(
      false
    );
    expect(isLateCancellation(classStart, new Date(2026, 5, 10, 18, 30, 0), 2)).toBe(
      false
    );
  });
});
