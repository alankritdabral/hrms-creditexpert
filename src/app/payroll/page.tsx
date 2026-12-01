"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { PayrollRun, PayrollStatus, PayrollItemSnapshot } from "@/lib/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useAuth } from "@/lib/auth-context";
import { nextPayrollStatus, attendanceImpact, runAttendanceImpact } from "@/lib/payroll-engine";
import { AttendanceImpactSummary } from "@/components/payroll/AttendanceImpactSummary";
import { PayslipVoucher } from "@/components/payroll/PayslipVoucher";
import {
  CircleDollarSign,
  Play,
  Lock,
  CheckCircle,
  FileSpreadsheet,
  CheckCheck,
  ShieldAlert,
  Building2,
  Eye,
  AlertCircle,
} from "lucide-react";
import { getISTMonthString } from "@/lib/attendance/ist-time";

const monthLabelOf = (month: string) =>
  new Date(`${month}-01T00:00:00`).toLocaleString("en-US", { month: "long", year: "numeric" });

export default function PayrollPage() {
  const { currentUser } = useAuth();
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [selectedRun, setSelectedRun] = useState<PayrollRun | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // New Payroll Modal State
  const [isNewRunModalOpen, setIsNewRunModalOpen] = useState(false);
  const [newRunMonth, setNewRunMonth] = useState(getISTMonthString());
  const [newRunLabel, setNewRunLabel] = useState(monthLabelOf(getISTMonthString()));
  const [isCalculating, setIsCalculating] = useState(false);

  // Payslip Modal State
  const [activePayslipItem, setActivePayslipItem] = useState<PayrollItemSnapshot | null>(null);

  // Lifecycle Advance Action
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const canManagePayroll = ["admin", "hr"].includes(currentUser.role);

  const loadRuns = async () => {
    try {
      const res = await fetch("/api/payroll");
      const data = await res.json();
      if (data.success && data.data) {
        setRuns(data.data);
        if (data.data.length > 0) {
          setSelectedRun(data.data[0]);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRuns();
  }, []);

  const handleCalculatePayroll = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCalculating(true);
    try {
      const res = await fetch("/api/payroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month: newRunMonth,
          periodLabel: newRunLabel,
          actor: { name: currentUser.name, role: currentUser.role },
        }),
      });
      const data = await res.json();
      if (data.success) {
        setIsNewRunModalOpen(false);
        loadRuns();
        setSelectedRun(data.data);
      } else {
        alert(data.error || "Failed to calculate payroll");
      }
    } catch (e) {
      console.error(e);
      alert("Error initiating payroll calculation");
    } finally {
      setIsCalculating(false);
    }
  };

  const handleAdvanceLifecycle = async (targetStatus: PayrollStatus) => {
    if (!selectedRun) return;
    setIsUpdatingStatus(true);
    try {
      const res = await fetch("/api/payroll", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          runId: selectedRun.id,
          status: targetStatus,
          actor: { name: currentUser.name, role: currentUser.role },
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSelectedRun(data.data);
        loadRuns();
      } else {
        alert(data.error || "Failed to update lifecycle");
      }
    } catch (e) {
      console.error(e);
      alert("Error updating payroll status");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const lifecycleStages: { key: PayrollStatus; label: string }[] = [
    { key: "DRAFT", label: "Draft" },
    { key: "ATTENDANCE_LOCKED", label: "Attendance Locked" },
    { key: "CALCULATED", label: "Calculated" },
    { key: "HR_REVIEW", label: "HR Review" },
    { key: "APPROVED", label: "Approved" },
    { key: "FINALIZED", label: "Finalized (Snapshot)" },
    { key: "PAYSLIP_GENERATED", label: "Payslips Ready" },
    { key: "PAID", label: "Disbursed / Paid" },
  ];

  const currentStageIndex = selectedRun
    ? lifecycleStages.findIndex((s) => s.key === selectedRun.status)
    : 0;

  const nextStage = selectedRun ? nextPayrollStatus(selectedRun.status) : null;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <CircleDollarSign className="w-6 h-6 text-brand-600" />
            Payroll Engine & Lifecycle Control
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Server-side calculation engine, statutory PF deductions, unexcused absence LOP, and snapshot versioning.
          </p>
        </div>
        {canManagePayroll && (
          <Button
            onClick={() => setIsNewRunModalOpen(true)}
            size="sm"
            icon={<Play className="w-4 h-4" />}
            className="bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20"
          >
            Compute New Payroll Run
          </Button>
        )}
      </div>

      {/* Runs Selector Tab Bar */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 border-b border-slate-800 -mx-3 px-3 sm:mx-0 sm:px-0">
        {runs.map((r) => {
          const isSelected = selectedRun?.id === r.id;
          return (
            <button
              key={r.id}
              onClick={() => setSelectedRun(r)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
                isSelected
                  ? "bg-slate-800 text-white border border-slate-700 shadow-md"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"
              }`}
            >
              <span className="font-mono">{r.runCode}</span>
              <span>({r.periodLabel})</span>
              <Badge
                variant={
                  r.status === "PAID"
                    ? "success"
                    : r.status === "FINALIZED"
                    ? "indigo"
                    : "warning"
                }
                className="text-[10px]"
              >
                {r.status}
              </Badge>
            </button>
          );
        })}
      </div>

      {selectedRun && (
        <>
          {/* Controlled Lifecycle Stepper (Section 10 of PRD) */}
          <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <span className="text-xs text-brand-400 font-semibold uppercase tracking-wider">
                  Lifecycle Workflow Stage
                </span>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <span>{selectedRun.periodLabel}</span>
                  <Badge variant="indigo">{selectedRun.status}</Badge>
                </h3>
              </div>

              {canManagePayroll && nextStage && (
                <Button
                  size="sm"
                  isLoading={isUpdatingStatus}
                  onClick={() => handleAdvanceLifecycle(nextStage)}
                  icon={nextStage === "FINALIZED" ? <Lock className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                  className={nextStage === "FINALIZED" ? "bg-purple-600 hover:bg-purple-500" : "bg-brand-600"}
                >
                  Advance to: {nextStage.replace("_", " ")}
                </Button>
              )}
            </div>

            {/* Visual Stepper Track */}
            <div className="relative overflow-x-auto no-scrollbar pb-2 -mx-3 px-3 sm:mx-0 sm:px-0">
              <div className="flex items-center justify-between min-w-[700px]">
                {lifecycleStages.map((stage, idx) => {
                  const isDone = idx < currentStageIndex;
                  const isCurrent = idx === currentStageIndex;
                  return (
                    <div key={stage.key} className="flex-1 flex flex-col items-center relative text-center">
                      {/* Connecting Line */}
                      {idx !== 0 && (
                        <div
                          className={`absolute top-3.5 right-1/2 w-full h-0.5 -z-10 ${
                            idx <= currentStageIndex ? "bg-brand-500" : "bg-slate-800"
                          }`}
                        />
                      )}

                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                          isDone
                            ? "bg-emerald-500 text-[#2E2E2E]"
                            : isCurrent
                            ? "bg-brand-600 text-[#2E2E2E] ring-4 ring-brand-500/30 animate-pulse"
                            : "bg-slate-800 text-slate-500 border border-slate-700"
                        }`}
                      >
                        {isDone ? <CheckCircle className="w-4 h-4" /> : idx + 1}
                      </div>

                      <span
                        className={`text-[10px] mt-2 font-medium tracking-tight ${
                          isCurrent
                            ? "text-brand-400 font-bold"
                            : isDone
                            ? "text-slate-300"
                            : "text-slate-500"
                        }`}
                      >
                        {stage.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {selectedRun.status === "FINALIZED" && (
              <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-300 flex items-center gap-2">
                <Lock className="w-4 h-4" />
                <span>
                  <strong>Snapshot Locked:</strong> Finalized on{" "}
                  {selectedRun.finalizedAt ? new Date(selectedRun.finalizedAt).toLocaleDateString() : "today"}. Values
                  cannot be altered by future salary revisions.
                </span>
              </div>
            )}
          </div>

          {/* Key Financial Totals Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="glass-card rounded-2xl p-5 border border-slate-800">
              <span className="text-slate-400 text-xs">Total Employees</span>
              <p className="text-2xl font-bold text-white mt-1">{selectedRun.totalEmployees}</p>
              <span className="text-[11px] text-slate-500">Active roster payroll</span>
            </div>
            <div className="glass-card rounded-2xl p-5 border border-slate-800">
              <span className="text-slate-400 text-xs">Gross Earnings</span>
              <p className="text-2xl font-bold text-brand-400 mt-1">
                ₹{selectedRun.totalGross.toLocaleString("en-IN")}
              </p>
              <span className="text-[11px] text-slate-500">Basic + HRA + Incentives</span>
            </div>
            <div className="glass-card rounded-2xl p-5 border border-slate-800">
              <span className="text-slate-400 text-xs">Total Deductions</span>
              <p className="text-2xl font-bold text-rose-400 mt-1">
                -₹{selectedRun.totalDeductions.toLocaleString("en-IN")}
              </p>
              <span className="text-[11px] text-slate-500">PF + PT + LOP</span>
            </div>
            <div className="glass-card rounded-2xl p-5 border border-slate-800">
              <span className="text-slate-400 text-xs">Net Disbursement</span>
              <p className="text-2xl font-bold text-emerald-400 mt-1">
                ₹{selectedRun.totalNet.toLocaleString("en-IN")}
              </p>
              <span className="text-[11px] text-slate-500">Total Take-Home Pay</span>
            </div>
          </div>

          {/* Payroll Breakdown Snapshot Table (PRD Section 11) */}
          <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-white text-base">Employee Payroll Breakdown</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Detailed snapshot of earnings, overtime, incentives, statutory PF, and LOP deductions.
                </p>
              </div>
              <Badge variant="indigo">{selectedRun.items.length} Employees</Badge>
            </div>

            <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
              <table className="w-full text-left text-xs min-w-[860px]">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-3 font-medium">Employee</th>
                    <th className="pb-3 font-medium">Basic</th>
                    <th className="pb-3 font-medium">HRA</th>
                    <th className="pb-3 font-medium">Incentive</th>
                    <th className="pb-3 font-medium">OT / Bonus</th>
                    <th className="pb-3 font-medium">PF</th>
                    <th className="pb-3 font-medium">PT</th>
                    <th className="pb-3 font-medium">Absent</th>
                    <th className="pb-3 font-medium">Leave</th>
                    <th className="pb-3 font-medium">Half day</th>
                    <th className="pb-3 font-medium font-bold text-white">Net Pay</th>
                    <th className="pb-3 font-medium text-right">Payslip</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {selectedRun.items.map((item) => (
                    <tr key={item.employeeId} className="hover:bg-slate-800/20">
                      <td className="py-3 font-medium text-slate-200">
                        <div>{item.employeeName}</div>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {item.employeeId} • {item.department}
                        </span>
                      </td>
                      <td className="py-3 text-slate-300">₹{item.basic.toLocaleString("en-IN")}</td>
                      <td className="py-3 text-slate-300">₹{item.hra.toLocaleString("en-IN")}</td>
                      <td className="py-3 text-emerald-400 font-medium">
                        {item.incentive > 0 ? `+₹${item.incentive.toLocaleString("en-IN")}` : "—"}
                      </td>
                      <td className="py-3 text-slate-300">
                        {item.overtime > 0 ? `+₹${item.overtime}` : "—"}
                      </td>
                      <td className="py-3 text-rose-400">-₹{item.employeePf}</td>
                      <td className="py-3 text-rose-400">-₹{item.professionalTax}</td>
                      <td className="py-3 text-rose-400">
                        {attendanceImpact(item).absentAmount > 0
                          ? `-₹${attendanceImpact(item).absentAmount} (${attendanceImpact(item).absentDays}d)`
                          : "₹0"}
                      </td>
                      <td className="py-3 text-rose-400">
                        {attendanceImpact(item).leaveAmount > 0
                          ? `-₹${attendanceImpact(item).leaveAmount} (${attendanceImpact(item).leaveDays}d)`
                          : "₹0"}
                      </td>
                      <td className="py-3 text-rose-400">
                        {attendanceImpact(item).halfDayAmount > 0
                          ? `-₹${attendanceImpact(item).halfDayAmount} (${attendanceImpact(item).halfDayCount}×½d)`
                          : "₹0"}
                      </td>
                      <td className="py-3 font-bold text-emerald-400 font-mono text-sm">
                        ₹{item.netSalary.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={<Eye className="w-3.5 h-3.5" />}
                          onClick={() => setActivePayslipItem(item)}
                          className="text-xs py-1 px-2.5 text-brand-400 hover:text-white"
                        >
                          Payslip
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <AttendanceImpactSummary
              impact={runAttendanceImpact(selectedRun.items)}
              tone="dark"
              title={`Pay affected by attendance, all ${selectedRun.items.length} employees`}
            />
          </div>
        </>
      )}

      {/* Compute New Payroll Modal */}
      <Modal
        isOpen={isNewRunModalOpen}
        onClose={() => setIsNewRunModalOpen(false)}
        title="Compute Server-Side Payroll Run"
        subtitle="The server engine will pull attendance, compute unapproved LOP, fetch approved incentives, calculate statutory PF, and build a provisional snapshot."
        maxWidth="md"
      >
        <form onSubmit={handleCalculatePayroll} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Payroll Period (Month & Year) *
            </label>
            <input
              type="month"
              required
              value={newRunMonth}
              onChange={(e) => {
                setNewRunMonth(e.target.value);
                const [year, month] = e.target.value.split("-");
                const monthName = new Date(Number(year), Number(month) - 1).toLocaleString("en-US", {
                  month: "long",
                });
                setNewRunLabel(`${monthName} ${year}`);
              }}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Period Label *</label>
            <input
              type="text"
              required
              value={newRunLabel}
              onChange={(e) => setNewRunLabel(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-500"
            />
          </div>

          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-400 space-y-1">
            <span className="font-semibold text-slate-300 block">Automatic Server-Side Logic:</span>
            <p>• Pulls all active employees and active salary structures.</p>
            <p>• Calculates LOP from unexcused absence records.</p>
            <p>• Integrates approved incentives for {newRunMonth}.</p>
            <p>• Computes employee PF from each salary structure (no professional tax is deducted).</p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-800">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsNewRunModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={isCalculating}>
              Run Calculation Engine
            </Button>
          </div>
        </form>
      </Modal>

      {/* Payslip View Modal (Section 13 of PRD) */}
      <Modal
        isOpen={!!activePayslipItem}
        onClose={() => setActivePayslipItem(null)}
        title="Official Payslip Voucher"
        subtitle={`Payslip Ref: PAY-${selectedRun?.month}-${activePayslipItem?.employeeId}`}
        maxWidth="2xl"
      >
        {activePayslipItem && (
          <PayslipVoucher
            item={activePayslipItem}
            periodLabel={selectedRun?.periodLabel}
            month={selectedRun?.month}
            status={selectedRun?.status}
            tone="dark"
            onClose={() => setActivePayslipItem(null)}
          />
        )}
      </Modal>
    </div>
  );
}
