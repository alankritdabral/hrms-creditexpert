import { describe, expect, it } from "vitest";
import { selectReminderTargets } from "@/lib/attendance/reminder-targets";
import type { AttendancePolicy, CustomRole, UserAccount } from "@/lib/types";

const policy = {} as AttendancePolicy;

const roles: CustomRole[] = [
  {
    id: "early",
    name: "Early",
    description: "",
    sections: ["dashboard"],
    timingSlot: "timing1",
    isSystem: false,
    color: "",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

const account = (employeeId: string, extra: Partial<UserAccount> = {}): UserAccount => ({
  uid: `uid-${employeeId}`,
  employeeId,
  email: `${employeeId.toLowerCase()}@example.com`,
  password: "x",
  name: employeeId,
  role: "early",
  branch: "Rudrapur",
  department: "Sales",
  avatar: "",
  status: "Active",
  createdAt: "2026-01-01T00:00:00.000Z",
  ...extra,
});

describe("selectReminderTargets inactive-employee filter", () => {
  it("skips an active account whose linked employee record is inactive", () => {
    const targets = selectReminderTargets({
      scope: "other",
      today: "2026-12-11",
      accounts: [account("EMP-ACTIVE"), account("EMP-RESIGNED")],
      roles,
      policy,
      holidays: [],
      leaves: [],
      markedEmployeeIds: new Set(),
      inactiveEmployeeIds: new Set(["emp-resigned"]),
    });

    expect(targets.map((t) => t.account.employeeId)).toEqual(["EMP-ACTIVE"]);
  });

  it("still mails everyone when inactiveEmployeeIds is omitted (no behavior change)", () => {
    const targets = selectReminderTargets({
      scope: "other",
      today: "2026-12-11",
      accounts: [account("EMP-ACTIVE"), account("EMP-RESIGNED")],
      roles,
      policy,
      holidays: [],
      leaves: [],
      markedEmployeeIds: new Set(),
    });

    expect(targets.map((t) => t.account.employeeId).sort()).toEqual(["EMP-ACTIVE", "EMP-RESIGNED"]);
  });
});
