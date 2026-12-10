import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { isFirestoreConfigured } from "@/lib/firestore-service";
import { createUserAccount, getAttendanceRecords, punchAttendance, saveCustomRole, updateAttendanceRecord } from "./db-adapter";
import type { UserAccount } from "@/lib/types";

const actor = { name: "Tester", role: "admin" };

// 2026-12-07 is a Monday, after the 2026-12-01 universal-timing effective date.
// IST = UTC + 5:30, so 10:16 IST is 04:46 UTC.
const at = (day: number, istHHmm: string) => {
  const [h, m] = istHHmm.split(":").map(Number);
  vi.setSystemTime(new Date(Date.UTC(2026, 11, day, h - 5, m - 30)));
};

// Every branch and role now follows the same universal office timing (see late-policy.ts).
const account = (employeeId: string, role: string, branch: UserAccount["branch"] = "Rudrapur"): UserAccount => ({
  uid: `uid-${employeeId}`,
  employeeId,
  email: `${employeeId.toLowerCase()}@example.com`,
  password: "x",
  name: employeeId,
  role,
  branch,
  department: "Sales",
  avatar: "",
  status: "Active",
  createdAt: "2026-01-01T00:00:00.000Z",
});

describe("punchAttendance with universal office timing (10:00, late after 10:15, half day after 10:30)", () => {
  beforeAll(() => {
    // These tests write attendance, roles and accounts: they must only ever use the in-memory store.
    if (isFirestoreConfigured()) throw new Error("Refusing to run: Firestore credentials are present in the test environment.");
  });

  beforeEach(async () => {
    vi.useFakeTimers();
    await saveCustomRole({ id: "early-team", name: "Early Team", sections: ["dashboard"], timingSlot: "timing1" });
    await saveCustomRole({ id: "standard-team", name: "Standard Team", sections: ["dashboard"], timingSlot: "timing2" });
  });
  afterEach(() => vi.useRealTimers());

  it("Late, Late, then Half Day from the 3rd late arrival in the week", async () => {
    await createUserAccount(account("EMP-T1A", "early-team"));
    at(7, "10:16");
    expect((await punchAttendance("EMP-T1A", "checkIn", actor)).status).toBe("Late");
    at(8, "10:20");
    expect((await punchAttendance("EMP-T1A", "checkIn", actor)).status).toBe("Late");
    at(9, "10:16");
    const third = await punchAttendance("EMP-T1A", "checkIn", actor);
    expect(third.status).toBe("Half Day");
    expect(third.lateArrival).toBe(true);
    expect(third.remarks).toMatch(/3rd late arrival/);
    at(10, "09:55");
    expect((await punchAttendance("EMP-T1A", "checkIn", actor)).status).toBe("Present");
  });

  it("the count resets on the next Monday", async () => {
    await createUserAccount(account("EMP-T1B", "early-team"));
    for (const d of [7, 8, 9]) {
      at(d, "10:16");
      await punchAttendance("EMP-T1B", "checkIn", actor);
    }
    at(14, "10:16"); // next Monday
    expect((await punchAttendance("EMP-T1B", "checkIn", actor)).status).toBe("Late");
  });

  it("after 10:30 is a Half Day even on the first late arrival", async () => {
    await createUserAccount(account("EMP-T1C", "early-team"));
    at(7, "10:35");
    const rec = await punchAttendance("EMP-T1C", "checkIn", actor);
    expect(rec.status).toBe("Half Day");
    expect(rec.remarks).toMatch(/after 10:30/);
  });

  it("HR excusing a late arrival (set to Present) frees the strike", async () => {
    await createUserAccount(account("EMP-T1D", "early-team"));
    at(7, "10:16");
    const first = await punchAttendance("EMP-T1D", "checkIn", actor);
    at(8, "10:16");
    await punchAttendance("EMP-T1D", "checkIn", actor);
    await updateAttendanceRecord(first.id, { status: "Present" }, actor);
    at(9, "10:16");
    expect((await punchAttendance("EMP-T1D", "checkIn", actor)).status).toBe("Late");
  });

  it("Timing 1 and Timing 2 follow the identical rule: on time to 10:15, then Late", async () => {
    await createUserAccount(account("EMP-T2A", "standard-team"));
    at(7, "10:15");
    expect((await punchAttendance("EMP-T2A", "checkIn", actor)).status).toBe("Present");
    at(8, "10:20");
    expect((await punchAttendance("EMP-T2A", "checkIn", actor)).status).toBe("Late");
  });

  it("uses the clocked-in employee's role, not the HR user's", async () => {
    await createUserAccount(account("EMP-T1E", "early-team"));
    at(7, "10:35");
    const rec = await punchAttendance("EMP-T1E", "checkIn", { name: "HR", role: "hr" });
    expect(rec.status).toBe("Half Day");
    expect((await getAttendanceRecords("2026-12-07")).some((r) => r.employeeId === "EMP-T1E")).toBe(true);
  });

  it("an account with no role slot falls back to Timing 2", async () => {
    await createUserAccount(account("EMP-NONE", "employee"));
    at(7, "10:10");
    expect((await punchAttendance("EMP-NONE", "checkIn", actor)).status).toBe("Present");
  });

  describe("Delhi branch timing (same universal rule, branch-wide)", () => {
    it("is Present to 10:15, Late 10:16-10:30, Half Day after 10:30", async () => {
      await createUserAccount(account("EMP-D1", "standard-team", "Delhi"));
      await createUserAccount(account("EMP-D2", "standard-team", "Delhi"));
      await createUserAccount(account("EMP-D3", "standard-team", "Delhi"));
      await createUserAccount(account("EMP-D4", "standard-team", "Delhi"));
      at(7, "10:15");
      expect((await punchAttendance("EMP-D1", "checkIn", actor)).status).toBe("Present");
      at(7, "10:16");
      expect((await punchAttendance("EMP-D2", "checkIn", actor)).status).toBe("Late");
      at(7, "10:30");
      expect((await punchAttendance("EMP-D3", "checkIn", actor)).status).toBe("Late");
      at(7, "10:31");
      const half = await punchAttendance("EMP-D4", "checkIn", actor);
      expect(half.status).toBe("Half Day");
      expect(half.remarks).toMatch(/after 10:30/);
    });

    it("Delhi follows the same timing whatever the role slot is", async () => {
      await createUserAccount(account("EMP-D5", "early-team", "Delhi"));
      at(7, "10:10");
      expect((await punchAttendance("EMP-D5", "checkIn", actor)).status).toBe("Present");
    });

    it("keeps the weekly rule: Late, Late, then Half Day on the 3rd late arrival", async () => {
      await createUserAccount(account("EMP-D6", "standard-team", "Delhi"));
      at(7, "10:20");
      expect((await punchAttendance("EMP-D6", "checkIn", actor)).status).toBe("Late");
      at(8, "10:20");
      expect((await punchAttendance("EMP-D6", "checkIn", actor)).status).toBe("Late");
      at(9, "10:20");
      const third = await punchAttendance("EMP-D6", "checkIn", actor);
      expect(third.status).toBe("Half Day");
      expect(third.remarks).toMatch(/3rd late arrival/);
    });

    it("does not count lates before the effective date (2026-12-01) as strikes", async () => {
      await createUserAccount(account("EMP-D7", "standard-team", "Delhi"));
      // Mon 30 Nov is before the 2026-12-01 effective date; the weekly count starts at zero from Dec 1.
      at(0, "10:20"); // 2026-11-30 (Monday of this week)
      await punchAttendance("EMP-D7", "checkIn", actor);
      at(1, "10:20"); // 2026-12-01
      await punchAttendance("EMP-D7", "checkIn", actor);
      at(2, "10:20"); // 2026-12-02
      expect((await punchAttendance("EMP-D7", "checkIn", actor)).status).toBe("Late");
    });

    it("an HR clock-in on someone's behalf uses the employee's branch, not HR's", async () => {
      await createUserAccount(account("EMP-D8", "standard-team", "Delhi"));
      at(7, "10:31");
      const rec = await punchAttendance("EMP-D8", "checkIn", { name: "HR", role: "hr" });
      expect(rec.status).toBe("Half Day");
    });
  });
});

describe("attendance duplicates", () => {
  beforeAll(() => {
    if (isFirestoreConfigured()) throw new Error("Refusing to run: Firestore credentials are present in the test environment.");
  });
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("a repeated punch on the same day does not add a second record", async () => {
    at(8, "10:16");
    await punchAttendance("EMP-DUP1", "checkIn", actor);
    await expect(punchAttendance("EMP-DUP1", "checkIn", actor)).rejects.toThrow(/already clocked in/);
    expect((await getAttendanceRecords({ employeeId: "EMP-DUP1" })).length).toBe(1);
  });

  it("an HR edit updates every record on that day, including older duplicates", async () => {
    const { upsertAttendanceRecord, createAttendanceRecord } = await import("./db-adapter");
    const base = { employeeId: "EMP-DUP2", employeeName: "Dup", date: "2026-12-06", totalWorkingHours: 0, breakDurationMinutes: 0, earlyDeparture: false, overtimeHours: 0, lateArrival: true, status: "Late" as const };
    vi.setSystemTime(new Date("2026-12-06T04:28:00Z"));
    await createAttendanceRecord({ ...base, checkIn: "10:18" }, actor);
    vi.setSystemTime(new Date("2026-12-06T05:00:00Z"));
    await createAttendanceRecord({ ...base, checkIn: "10:19" }, actor);
    await upsertAttendanceRecord({ employeeId: "EMP-DUP2", employeeName: "Dup" }, "2026-12-06", { status: "Present" }, actor);
    const recs = await getAttendanceRecords({ employeeId: "EMP-DUP2" });
    expect(recs.length).toBeGreaterThan(0);
    expect(recs.every((r) => r.status === "Present")).toBe(true);
  });
});
