"use client";

import React from "react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/Button";
import { AttendanceImpactSummary } from "@/components/payroll/AttendanceImpactSummary";
import { numberToIndianCurrencyWords, attendanceImpact } from "@/lib/payroll-engine";
import { PayrollItemSnapshot, PayrollStatus } from "@/lib/types";
import { Printer, TrendingUp, TrendingDown, ShieldCheck, Landmark } from "lucide-react";

const STATUS_LABEL: Partial<Record<PayrollStatus, string>> = {
  DRAFT: "Draft",
  ATTENDANCE_LOCKED: "Attendance Locked",
  CALCULATED: "Calculated",
  HR_REVIEW: "In HR Review",
  APPROVED: "Approved",
  FINALIZED: "Finalized",
  PAYSLIP_GENERATED: "Payslip Generated",
  PAID: "Paid",
};

function StatusChip({ status, tone }: { status?: PayrollStatus; tone: "light" | "dark" }) {
  if (!status) return null;
  const settled = status === "PAID" || status === "FINALIZED" || status === "PAYSLIP_GENERATED";
  const light = settled
    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : "bg-amber-50 text-amber-700 border-amber-200";
  const dark = settled
    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
    : "bg-amber-500/10 text-amber-400 border-amber-500/30";
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${
        tone === "dark" ? dark : light
      }`}
    >
      {settled && <ShieldCheck className="w-3 h-3" />}
      {STATUS_LABEL[status] || status}
    </span>
  );
}

function Field({ label, value, tone }: { label: string; value: React.ReactNode; tone: "light" | "dark" }) {
  return (
    <div className={`rounded-lg px-3 py-2 border ${tone === "dark" ? "border-slate-800 bg-slate-900/60" : "border-slate-200 bg-white"}`}>
      <span className={`block text-[9.5px] font-semibold uppercase tracking-wider ${tone === "dark" ? "text-slate-500" : "text-slate-400"}`}>
        {label}
      </span>
      <span className={`text-[11.5px] ${tone === "dark" ? "text-slate-200" : "text-slate-800"}`}>{value}</span>
    </div>
  );
}

function LedgerRow({
  label,
  value,
  tone,
  positive,
  negative,
  bold,
}: {
  label: string;
  value: string;
  tone: "light" | "dark";
  positive?: boolean;
  negative?: boolean;
  bold?: boolean;
}) {
  const base = tone === "dark" ? "text-slate-300" : "text-slate-600";
  const valueColor = positive
    ? tone === "dark"
      ? "text-emerald-400"
      : "text-emerald-700"
    : negative
      ? tone === "dark"
        ? "text-rose-400"
        : "text-rose-600"
      : tone === "dark"
        ? "text-slate-100"
        : "text-slate-900";
  return (
    <div className="flex justify-between gap-3">
      <span className={bold ? (tone === "dark" ? "text-white font-bold" : "text-slate-900 font-bold") : base}>{label}</span>
      <span className={`font-mono font-medium tabular-nums ${valueColor} ${bold ? "font-bold" : ""}`}>{value}</span>
    </div>
  );
}

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export function PayslipVoucher({
  item,
  periodLabel,
  month,
  status,
  tone = "light",
  onClose,
}: {
  item: PayrollItemSnapshot;
  periodLabel?: string;
  month?: string;
  status?: PayrollStatus;
  tone?: "light" | "dark";
  onClose: () => void;
}) {
  const dark = tone === "dark";
  const impact = attendanceImpact(item);

  return (
    <div id="payslip-print-area" className={`space-y-5 text-xs ${dark ? "text-slate-200" : "text-slate-800"}`}>
      {/* Letterhead */}
      <div
        className={`relative overflow-hidden rounded-2xl border ${
          dark ? "border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950" : "border-brand-100 bg-gradient-to-br from-brand-50 via-white to-white"
        }`}
      >
        <div className={`h-1.5 w-full ${dark ? "bg-gradient-to-r from-brand-600 via-brand-500 to-brand-700" : "bg-gradient-to-r from-brand-500 via-brand-400 to-brand-600"}`} />
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3.5 border-b border-dashed border-current/15">
            <div className="flex items-center gap-3">
              <div
                className={`relative h-10 w-auto flex items-center px-2.5 py-1 rounded-lg border shadow-2xs ${
                  dark ? "bg-[#2E2E2E] border-brand-500/20" : "bg-white border-slate-200"
                }`}
              >
                <Logo size="sm" tone={dark ? "dark" : "light"} />
              </div>
              <div>
                <h3 className={`font-bold text-sm tracking-tight ${dark ? "text-white" : "text-slate-900"}`}>AMORTAS</h3>
                <p className={`text-[10px] font-medium ${dark ? "text-brand-400" : "text-brand-600"}`}>HR &amp; Payroll Division • Corporate HQ</p>
              </div>
            </div>
            <div className="sm:text-right space-y-1.5">
              <span className={`text-[10px] font-bold uppercase tracking-[0.15em] ${dark ? "text-brand-400" : "text-brand-600"}`}>
                Official Payslip Voucher
              </span>
              <div className="flex sm:justify-end items-center gap-2">
                <span className={`font-mono text-[10px] ${dark ? "text-slate-500" : "text-slate-400"}`}>
                  REF: PAY-{month || "—"}-{item.employeeId}
                </span>
                <StatusChip status={status} tone={tone} />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-semibold uppercase tracking-wider ${dark ? "text-slate-500" : "text-slate-400"}`}>Pay Period</span>
            <span className={`font-bold text-sm ${dark ? "text-white" : "text-slate-900"}`}>{periodLabel || "—"}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Field label="Employee Name" value={<span className="font-semibold">{item.employeeName}</span>} tone={tone} />
            <Field label="Employee ID" value={<span className={`font-mono font-semibold ${dark ? "text-brand-400" : "text-brand-600"}`}>{item.employeeId}</span>} tone={tone} />
            <Field label="Designation" value={item.designation} tone={tone} />
            <Field label="Department" value={item.department} tone={tone} />
            <Field label="Bank Account" value={<span className="font-mono">{item.bankAccountMasked}</span>} tone={tone} />
            <Field label="IFSC Code" value={<span className="font-mono">{item.ifscCode}</span>} tone={tone} />
            <Field label="PAN (Masked)" value={<span className="font-mono">{item.panMasked}</span>} tone={tone} />
            <Field label="Loss of Pay" value={`${item.lopDays} day${item.lopDays === 1 ? "" : "s"}`} tone={tone} />
          </div>
        </div>
      </div>

      {/* Earnings & Deductions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className={`p-4 rounded-xl border space-y-2 ${dark ? "border-slate-800 bg-slate-900" : "border-slate-200 bg-white"}`}>
          <div className="flex items-center gap-2 pb-2 border-b border-dashed border-current/15 mb-1">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center ${dark ? "bg-emerald-500/15 text-emerald-400" : "bg-emerald-100 text-emerald-700"}`}>
              <TrendingUp className="w-3.5 h-3.5" />
            </span>
            <span className={`text-[11px] font-bold uppercase tracking-wider ${dark ? "text-emerald-400" : "text-emerald-700"}`}>Earnings</span>
          </div>
          <LedgerRow label="Basic Salary" value={inr(item.basic)} tone={tone} />
          {item.hra > 0 && <LedgerRow label="House Rent Allowance (HRA)" value={inr(item.hra)} tone={tone} />}
          {item.otherAllowance > 0 && <LedgerRow label="Other Allowances" value={inr(item.otherAllowance)} tone={tone} />}
          {item.incentive > 0 && <LedgerRow label="Incentives" value={`+${inr(item.incentive)}`} tone={tone} positive />}
          {item.overtime > 0 && <LedgerRow label="Overtime Payout" value={`+${inr(item.overtime)}`} tone={tone} positive />}
          <div className={`pt-2 border-t ${dark ? "border-slate-800" : "border-slate-200"}`}>
            <LedgerRow label="Gross Earnings" value={inr(item.grossEarnings)} tone={tone} positive bold />
          </div>
        </div>

        <div className={`p-4 rounded-xl border space-y-2 ${dark ? "border-slate-800 bg-slate-900" : "border-slate-200 bg-white"}`}>
          <div className="flex items-center gap-2 pb-2 border-b border-dashed border-current/15 mb-1">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center ${dark ? "bg-rose-500/15 text-rose-400" : "bg-rose-100 text-rose-700"}`}>
              <TrendingDown className="w-3.5 h-3.5" />
            </span>
            <span className={`text-[11px] font-bold uppercase tracking-wider ${dark ? "text-rose-400" : "text-rose-700"}`}>Deductions</span>
          </div>
          <LedgerRow label={`Employee PF${item.employeePf > 0 ? "" : " (₹0)"}`} value={`-${inr(item.employeePf)}`} tone={tone} negative />
          {item.professionalTax > 0 && <LedgerRow label="Professional Tax (PT)" value={`-${inr(item.professionalTax)}`} tone={tone} negative />}
          {impact.absentAmount > 0 && <LedgerRow label={`Absent (${impact.absentDays} days)`} value={`-${inr(impact.absentAmount)}`} tone={tone} negative />}
          {impact.leaveAmount > 0 && <LedgerRow label={`Leave (${impact.leaveDays} days)`} value={`-${inr(impact.leaveAmount)}`} tone={tone} negative />}
          {impact.halfDayAmount > 0 && (
            <LedgerRow label={`Half day (${impact.halfDayCount} × 0.5 day)`} value={`-${inr(impact.halfDayAmount)}`} tone={tone} negative />
          )}
          {item.otherDeductions > 0 && <LedgerRow label="Other Deductions" value={`-${inr(item.otherDeductions)}`} tone={tone} negative />}
          <div className={`pt-2 border-t ${dark ? "border-slate-800" : "border-slate-200"}`}>
            <LedgerRow label="Total Deductions" value={`-${inr(item.totalDeductions)}`} tone={tone} negative bold />
          </div>
        </div>
      </div>

      <AttendanceImpactSummary impact={impact} tone={tone} />

      {/* Net Pay */}
      <div
        className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          dark
            ? "bg-gradient-to-r from-brand-700 via-brand-600 to-brand-700 border border-brand-500/40"
            : "bg-gradient-to-r from-brand-500 via-brand-600 to-brand-500 border border-brand-700/20"
        }`}
      >
        <Landmark className="absolute -right-3 -bottom-4 w-24 h-24 text-white/10 rotate-[-8deg]" />
        <div className="relative">
          <span className="text-[10px] text-white/80 font-bold uppercase tracking-wider block">Net Payable Amount</span>
          <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono tabular-nums">{inr(item.netSalary)}</span>
          <p className="text-[11px] text-white/85 mt-0.5 italic">{numberToIndianCurrencyWords(item.netSalary)}</p>
        </div>
        <div className="relative sm:text-right">
          <span className="text-[10px] text-white/70 block uppercase tracking-wider">Employer PF (Company contribution)</span>
          <span className="text-white font-mono font-semibold">{inr(item.employerPf)}</span>
        </div>
      </div>

      {/* Footer */}
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-dashed ${dark ? "border-slate-800" : "border-slate-200"}`}>
        <p className={`text-[10px] italic ${dark ? "text-slate-500" : "text-slate-400"}`}>
          This is a system-generated payslip voucher and does not require a physical signature or stamp.
        </p>
        <div className="no-print flex flex-col-reverse sm:flex-row sm:items-center gap-2.5 shrink-0">
          <Button variant="outline" size="sm" icon={<Printer className="w-4 h-4" />} onClick={() => window.print()} className="w-full sm:w-auto justify-center">
            Print / Save PDF
          </Button>
          <Button size="sm" onClick={onClose} className="w-full sm:w-auto justify-center">
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
