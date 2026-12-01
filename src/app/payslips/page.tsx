"use client";

import React, { useState, useEffect } from "react";
import { PayrollRun, PayrollItemSnapshot } from "@/lib/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useAuth } from "@/lib/auth-context";
import { PayslipVoucher } from "@/components/payroll/PayslipVoucher";
import { FileSpreadsheet, Eye, Search } from "lucide-react";
import { getISTMonthString } from "@/lib/attendance/ist-time";

export default function PayslipsPage() {
  const { currentUser } = useAuth();
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(getISTMonthString());
  const [activeItem, setActiveItem] = useState<PayrollItemSnapshot | null>(null);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    try {
      const res = await fetch("/api/payroll");
      const data = await res.json();
      if (data.success && data.data) {
        setRuns(data.data);
        if (data.data.length > 0) {
          setSelectedMonth(data.data[0].month);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const activeRun = runs.find((r) => r.month === selectedMonth) || runs[0];

  const isEmployeeOnly = currentUser.role === "employee";
  let itemsToDisplay = activeRun?.items || [];

  if (isEmployeeOnly) {
    itemsToDisplay = itemsToDisplay.filter((i) => i.employeeId === currentUser.employeeId);
  }

  if (search) {
    itemsToDisplay = itemsToDisplay.filter(
      (i) =>
        i.employeeName.toLowerCase().includes(search.toLowerCase()) ||
        i.employeeId.toLowerCase().includes(search.toLowerCase()) ||
        i.department.toLowerCase().includes(search.toLowerCase())
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <FileSpreadsheet className="w-6 h-6 text-brand-600" />
            Monthly Payslips & Statements
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Official monthly compensation vouchers, statutory earnings and deductions, printable in PDF format.
          </p>
        </div>
      </div>

      {/* Selector & Search */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <span className="text-xs text-slate-600 font-semibold">Select Pay Period:</span>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:bg-white focus:border-brand-600 font-medium"
          >
            {runs.map((r) => (
              <option key={r.id} value={r.month}>
                {r.periodLabel} ({r.runCode})
              </option>
            ))}
          </select>
          <Badge variant="success">{activeRun?.status || "FINALIZED"}</Badge>
        </div>

        {!isEmployeeOnly && (
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search employee payslips..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:bg-white focus:border-brand-600"
            />
          </div>
        )}
      </div>

      {/* Payslips Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {itemsToDisplay.map((item) => (
          <div
            key={item.employeeId}
            className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-brand-300 shadow-xs hover:shadow-md transition-all space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">{item.employeeName}</h3>
                <span className="text-[11px] font-mono text-brand-600 font-semibold">{item.employeeId}</span>
                <span className="text-slate-500 text-[11px] block">{item.designation}</span>
              </div>
              <Badge variant="indigo" className="text-[10px]">
                {activeRun?.periodLabel}
              </Badge>
            </div>

            <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Gross Earnings:</span>
                <span className="text-slate-800 font-mono font-medium">₹{item.grossEarnings.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Deductions:</span>
                <span className="text-rose-600 font-mono font-medium">-₹{item.totalDeductions.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-slate-200 font-bold">
                <span className="text-slate-800">Net Take-Home:</span>
                <span className="text-emerald-600 font-mono text-sm">
                  ₹{item.netSalary.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                className="w-full text-xs"
                icon={<Eye className="w-3.5 h-3.5" />}
                onClick={() => setActiveItem(item)}
              >
                View Full Payslip
              </Button>
            </div>
          </div>
        ))}
      </div>

      {itemsToDisplay.length === 0 && (
        <div className="py-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200 shadow-xs text-xs">
          No payslip records found for this period.
        </div>
      )}

      {/* Printable Payslip Modal */}
      <Modal
        isOpen={!!activeItem}
        onClose={() => setActiveItem(null)}
        title="Official Payslip Voucher"
        subtitle={`Period: ${activeRun?.periodLabel} • Ref: PAY-${activeRun?.month}-${activeItem?.employeeId}`}
        maxWidth="2xl"
      >
        {activeItem && (
          <PayslipVoucher
            item={activeItem}
            periodLabel={activeRun?.periodLabel}
            month={activeRun?.month}
            status={activeRun?.status}
            tone="light"
            onClose={() => setActiveItem(null)}
          />
        )}
      </Modal>
    </div>
  );
}
