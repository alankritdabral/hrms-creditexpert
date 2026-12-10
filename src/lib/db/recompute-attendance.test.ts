import { beforeAll, describe, expect, it } from "vitest";
import { createAttendanceRecord, createUserAccount, getAttendanceRecords, recomputeAttendanceForMonth } from "./db-adapter";
import { isFirestoreConfigured } from "@/lib/firestore-service";
import type { UserAccount } from "@/lib/types";

const actor = { name: "Tester", role: "admin" };
// createAttendanceRecord ids come from Date.now(); space calls out so back-to-back inserts in this
// test don't collide on the same millisecond and silently overwrite each other.
const tick = () => new Promise((r) => setTimeout(r, 2));

const account = (employeeId: string): UserAccount => ({
  uid: `uid-${employeeId}`,
  employeeId,
  email: `${employeeId.toLowerCase()}@example.com`,
  password: "x",
  name: employeeId,
  role: "employee",
  branch: "Rudrapur",
  department: "Sales",
  avatar: "",
  status: "Active",
  createdAt: "2026-01-01T00:00:00.000Z",
});

describe("recomputeAttendanceForMonth", () => {
  beforeAll(() => {
    if (isFirestoreConfigured()) throw new Error("Refusing to run: Firestore credentials are present in the test environment.");
  });

  it("re-marks a month's records to the current timing rule, applying weekly strikes in date order", async () => {
    await createUserAccount(account("EMP-RC1"));
    // Monday 2026-12-07 through Wednesday 2026-12-09, all originally marked Present under an old rule.
    await createAttendanceRecord(
      { employeeId: "EMP-RC1", employeeName: "EMP-RC1", date: "2026-12-07", checkIn: "10:16", totalWorkingHours: 8, breakDurationMinutes: 60, status: "Present", lateArrival: false, earlyDeparture: false, overtimeHours: 0 },
      actor
    );
    await tick();
    await createAttendanceRecord(
      { employeeId: "EMP-RC1", employeeName: "EMP-RC1", date: "2026-12-08", checkIn: "10:16", totalWorkingHours: 8, breakDurationMinutes: 60, status: "Present", lateArrival: false, earlyDeparture: false, overtimeHours: 0 },
      actor
    );
    await tick();
    await createAttendanceRecord(
      { employeeId: "EMP-RC1", employeeName: "EMP-RC1", date: "2026-12-09", checkIn: "10:16", totalWorkingHours: 8, breakDurationMinutes: 60, status: "Present", lateArrival: false, earlyDeparture: false, overtimeHours: 0 },
      actor
    );
    await tick();
    // A Leave record with no check-in must be left untouched.
    await createAttendanceRecord(
      { employeeId: "EMP-RC1", employeeName: "EMP-RC1", date: "2026-12-10", totalWorkingHours: 0, breakDurationMinutes: 0, status: "Leave", lateArrival: false, earlyDeparture: false, overtimeHours: 0 },
      actor
    );

    const result = await recomputeAttendanceForMonth("2026-12", actor);
    expect(result.updated).toBeGreaterThanOrEqual(3);

    const recs = await getAttendanceRecords({ employeeId: "EMP-RC1" });
    const byDate = Object.fromEntries(recs.map((r) => [r.date, r]));
    expect(byDate["2026-12-07"].status).toBe("Late");
    expect(byDate["2026-12-08"].status).toBe("Late");
    expect(byDate["2026-12-09"].status).toBe("Half Day"); // 3rd late this week
    expect(byDate["2026-12-09"].remarks).toMatch(/3rd late arrival/);
    expect(byDate["2026-12-10"].status).toBe("Leave"); // untouched, no check-in
  });
});
