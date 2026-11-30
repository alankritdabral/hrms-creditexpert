import { describe, expect, it } from "vitest";
import {
  attachTemporaryEmployee,
  createAsset,
  createAttendanceRecord,
  createDocument,
  createEmployee,
  createLeaveRequest,
  createLoginSheetEntries,
  createRequest,
  createTemporaryEmployeeByName,
  createUserAccount,
  deleteAllEmployeeLoginData,
  getAssets,
  getAttendanceRecords,
  getDocuments,
  getEmployeeLogins,
  getLeaveRequests,
  getRequests,
  punchAttendance,
  saveEmployeeLogin,
  ConflictError,
  getEmployees,
  getUserAccountByEmployeeId,
  getLoginSheetEntries,
  ValidationError,
} from "@/lib/db/db-adapter";

// No Firestore is configured under vitest, so the adapter uses its in-memory store.
const actor = { name: "Tester", role: "hr" };
const row = { customerName: "AMIT", date: "2099-02-10", bankName: "AXIS BANK", amount: 100000, status: "SENT" };

describe("attachTemporaryEmployee", () => {
  it("moves login sheet rows to the registered employee and removes the temporary record", async () => {
    const temp = await createTemporaryEmployeeByName("Sunil Rawat", "Delhi", actor);
    const { id: _i, employeeId: _e, createdAt: _c, updatedAt: _u, ...rest } = temp;
    const real = await createEmployee({ ...rest, isTemporary: false, employment: { ...rest.employment, employmentStatus: "Active" } }, actor);
    await createLoginSheetEntries({ employeeId: temp.employeeId, empName: "Sunil Rawat" }, [row], actor);

    const result = await attachTemporaryEmployee(temp.employeeId, real.employeeId, actor);
    expect(result.loginSheetRows).toBe(1);

    const rows = (await getLoginSheetEntries("2099-02-01", "2099-02-28")).filter((r) => r.customerName === "AMIT");
    expect(rows.every((r) => r.employeeId === real.employeeId)).toBe(true);
    expect((await getEmployees()).some((e) => e.employeeId === temp.employeeId)).toBe(false);
  });

  it("refuses a source that is not temporary, and attaching to another temporary employee", async () => {
    const a = await createTemporaryEmployeeByName("Temp One", "Delhi", actor);
    const b = await createTemporaryEmployeeByName("Temp Two", "Delhi", actor);
    await expect(attachTemporaryEmployee(a.employeeId, b.employeeId, actor)).rejects.toBeInstanceOf(ValidationError);
    await expect(attachTemporaryEmployee(a.employeeId, a.employeeId, actor)).rejects.toBeInstanceOf(ValidationError);
  });

  async function registeredCopyOf(temp: Awaited<ReturnType<typeof createTemporaryEmployeeByName>>) {
    const { id: _i, employeeId: _e, createdAt: _c, updatedAt: _u, ...rest } = temp;
    return createEmployee({ ...rest, isTemporary: false, employment: { ...rest.employment, employmentStatus: "Active" } }, actor);
  }
  const account = (employeeId: string, email: string) => ({
    uid: `uid-${employeeId}`,
    employeeId,
    email,
    password: "x",
    name: "Person",
    role: "employee" as const,
    branch: "Delhi" as const,
    department: "Sales",
    avatar: "",
    status: "Active" as const,
    createdAt: new Date().toISOString(),
  });

  it("moves the login account of the temporary record onto the registered employee", async () => {
    const temp = await createTemporaryEmployeeByName("Account Mover", "Delhi", actor);
    const real = await registeredCopyOf(temp);
    await createUserAccount(account(temp.employeeId, "account.mover@example.com"));

    const result = await attachTemporaryEmployee(temp.employeeId, real.employeeId, actor);
    expect(result.accountMoved).toBe(true);
    expect((await getUserAccountByEmployeeId(real.employeeId))?.email).toBe("account.mover@example.com");
    expect(await getUserAccountByEmployeeId(temp.employeeId)).toBeNull();
    expect((await getEmployees()).some((e) => e.employeeId === temp.employeeId)).toBe(false);
  });

  it("stays blocked, changing nothing, when both records already have a login account", async () => {
    const temp = await createTemporaryEmployeeByName("Two Accounts", "Delhi", actor);
    const real = await registeredCopyOf(temp);
    await createUserAccount(account(temp.employeeId, "two.a@example.com"));
    await createUserAccount(account(real.employeeId, "two.b@example.com"));

    await expect(attachTemporaryEmployee(temp.employeeId, real.employeeId, actor)).rejects.toBeInstanceOf(ConflictError);
    expect((await getUserAccountByEmployeeId(temp.employeeId))?.email).toBe("two.a@example.com");
    expect((await getEmployees()).some((e) => e.employeeId === temp.employeeId)).toBe(true);
  });

  it("moves attendance, documents, leave requests, assets and HR requests to the registered employee", async () => {
    const temp = await createTemporaryEmployeeByName("Moves Everything", "Delhi", actor);
    const real = await registeredCopyOf(temp);

    await createAttendanceRecord(
      { employeeId: temp.employeeId, employeeName: "Moves Everything", date: "2097-05-10", totalWorkingHours: 8, breakDurationMinutes: 60, status: "Present", lateArrival: false, earlyDeparture: false, overtimeHours: 0 },
      actor
    );
    await createDocument({ employeeId: temp.employeeId, employeeName: "Moves Everything", documentType: "PAN", title: "PAN Card", fileUrl: "https://x/pan.pdf", uploadedBy: actor.name, uploadDate: new Date().toISOString(), status: "Pending" }, actor);
    await createLeaveRequest({ employeeId: temp.employeeId, employeeName: "Moves Everything", department: "Sales", leaveType: "Casual", startDate: "2097-05-01", endDate: "2097-05-01", days: 1, reason: "Personal", status: "Pending" } as any, actor);
    await createAsset({ assetTag: `LAP-${Date.now()}`, type: "Laptop", model: "X1", serialNumber: "SN1", assignedToEmployeeId: temp.employeeId, assignedToName: "Moves Everything", status: "Assigned" as any }, actor);
    await createRequest({ employeeId: temp.employeeId, employeeName: "Moves Everything", requestType: "Salary Certificate", subject: "Need certificate", details: "For loan" }, actor);

    const result = await attachTemporaryEmployee(temp.employeeId, real.employeeId, actor);
    expect(result.attendance).toBe(1);
    expect(result.documents).toBe(1);
    expect(result.leaves).toBe(1);
    expect(result.assets).toBe(1);
    expect(result.requests).toBe(1);

    expect((await getAttendanceRecords("2097-05-10")).some((a) => a.employeeId === real.employeeId)).toBe(true);
    expect((await getDocuments(real.employeeId)).length).toBe(1);
    expect((await getLeaveRequests(real.employeeId)).length).toBe(1);
    expect((await getAssets()).some((a) => a.assignedToEmployeeId === real.employeeId)).toBe(true);
    expect((await getRequests(real.employeeId)).length).toBe(1);
  });

  it("leaves an attendance record behind when the target already has one for that day", async () => {
    const temp = await createTemporaryEmployeeByName("Same Day Clash", "Delhi", actor);
    const real = await registeredCopyOf(temp);

    await punchAttendance(real.employeeId, "checkIn", actor);
    await punchAttendance(temp.employeeId, "checkIn", actor);

    const result = await attachTemporaryEmployee(temp.employeeId, real.employeeId, actor);
    expect(result.attendance).toBe(0);
    expect(result.attendanceSkipped).toBe(1);
  });

  it("deleteAllEmployeeLoginData removes every month's record and sheet row for that employee only", async () => {
    const a = await createTemporaryEmployeeByName("Wipe Me", "Delhi", actor);
    const b = await createTemporaryEmployeeByName("Keep Me", "Delhi", actor);
    for (const month of ["2098-03", "2098-04"]) {
      await saveEmployeeLogin({ employeeId: a.employeeId, month, loginCommitment: 5 }, actor);
    }
    await createLoginSheetEntries({ employeeId: a.employeeId, empName: "Wipe Me" }, [{ ...row, date: "2098-03-10" }], actor);
    await createLoginSheetEntries({ employeeId: b.employeeId, empName: "Keep Me" }, [{ ...row, date: "2098-03-10" }], actor);

    const result = await deleteAllEmployeeLoginData(a.employeeId, actor);
    expect(result).toEqual({ loginRecords: 2, loginSheetRows: 1 });

    const march = await getEmployeeLogins("2098-03");
    const mine = march.find((l) => l.employeeId === a.employeeId);
    expect(mine?.loginsCount ?? 0).toBe(0);
    expect(mine?.loginCommitment ?? 0).toBe(0);
    expect((await getLoginSheetEntries("2098-03-01", "2098-03-31")).map((r) => r.employeeId)).toEqual([b.employeeId]);
  });
});
