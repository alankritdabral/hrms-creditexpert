export type UserRole = "admin" | "hr" | "employee" | (string & {});

export interface AppSection {
  id: string;
  name: string;
  description: string;
  path: string;
  category: "Core" | "Human Resources" | "Finance & Operations" | "Administration";
}

export const APP_SECTIONS: AppSection[] = [
  { id: "dashboard", name: "Dashboard", description: "Personal & branch overview metrics", path: "/dashboard", category: "Core" },
  { id: "profile", name: "My Profile", description: "Personal profile, photo & KYC", path: "/employees", category: "Core" },
  { id: "employees", name: "Employees Directory", description: "Employee management, profiles & CTC", path: "/employees", category: "Human Resources" },
  { id: "onboarding", name: "Onboarding", description: "New hire candidate verification & documents", path: "/onboarding", category: "Human Resources" },
  { id: "attendance", name: "Attendance Hub", description: "Daily punches, geofencing & timesheets", path: "/attendance", category: "Human Resources" },
  { id: "leaves", name: "Leave Management", description: "Apply and approve employee leaves", path: "/leaves", category: "Human Resources" },
  { id: "holidays", name: "Holiday Calendar", description: "Company and branch holiday schedule", path: "/holidays", category: "Human Resources" },
  { id: "payroll", name: "Payroll Engine", description: "Monthly payroll processing & salary computation", path: "/payroll", category: "Finance & Operations" },
  { id: "logins", name: "Logins & Disbursals", description: "Loan applications, commitments & bank disbursals", path: "/logins", category: "Finance & Operations" },
  { id: "login_sheet", name: "Login Sheet", description: "Daily file-wise login sheet: customer, bank, DSA, status & amounts", path: "/login-sheet", category: "Finance & Operations" },
  { id: "incentives", name: "Incentives Hub", description: "Monthly sales incentive calculation & slabs", path: "/incentives", category: "Finance & Operations" },
  { id: "payslips", name: "Payslips", description: "Monthly payslips view and PDF download", path: "/payslips", category: "Finance & Operations" },
  { id: "documents", name: "Documents Vault", description: "Employee verification documents & expiry alerts", path: "/documents", category: "Human Resources" },
  { id: "assets", name: "Asset Management", description: "Laptops, phones & equipment tracking", path: "/assets", category: "Administration" },
  { id: "requests", name: "HR Helpdesk Requests", description: "Employee tickets, queries and resolutions", path: "/requests", category: "Core" },
  { id: "announcements", name: "Announcements", description: "Broadcast company notices and news", path: "/announcements", category: "Core" },
  { id: "reports", name: "Reports & Analytics", description: "Exportable CSV reports and branch charts", path: "/reports", category: "Administration" },
  { id: "audit_logs", name: "Audit Trail", description: "Security activity log & system changes", path: "/audit-logs", category: "Administration" },
  { id: "settings", name: "Policy & Settings", description: "Attendance policies, geofence, and roles", path: "/settings", category: "Administration" },
];

export interface CustomRole {
  id: string;
  name: string;
  description: string;
  isSystem: boolean;
  color: string;
  sections: string[];
  /** Extra API permissions for this role beyond self-service (an allow-list; see GRANTABLE_PERMISSIONS). */
  permissions?: string[];
  /** Attendance timing slot for everyone in this role. Missing means Timing 2 (the standard timing). */
  timingSlot?: TimingSlotId;
  createdAt: string;
  updatedAt?: string;
  userCount?: number;
}

export const DEFAULT_ROLES: CustomRole[] = [
  {
    id: "admin",
    name: "Admin",
    description: "Full super-administrator access across all branches and modules",
    isSystem: true,
    color: "blue",
    sections: APP_SECTIONS.map((s) => s.id),
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "hr",
    name: "HR",
    description: "Complete Human Resources, Payroll, and workforce administrative access",
    isSystem: true,
    color: "emerald",
    sections: APP_SECTIONS.map((s) => s.id),
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "employee",
    name: "Employee",
    description: "Standard self-service access for daily attendance, leaves, logins, and payslips",
    isSystem: true,
    color: "purple",
    sections: [
      "dashboard",
      "profile",
      "attendance",
      "leaves",
      "holidays",
      "logins",
      "login_sheet",
      "incentives",
      "payslips",
      "requests",
      "announcements",
    ],
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "branch_manager",
    name: "Branch Manager",
    description: "Branch supervisory access for team attendance, leaves, loans, and reporting",
    isSystem: false,
    color: "indigo",
    sections: [
      "dashboard",
      "profile",
      "employees",
      "attendance",
      "leaves",
      "holidays",
      "logins",
      "login_sheet",
      "incentives",
      "payslips",
      "assets",
      "requests",
      "announcements",
      "reports",
    ],
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "team_lead",
    name: "Team Lead",
    description: "Sales & operations team leadership with attendance, leave tracking, and loan file visibility",
    isSystem: false,
    color: "amber",
    sections: [
      "dashboard",
      "profile",
      "attendance",
      "leaves",
      "holidays",
      "logins",
      "login_sheet",
      "incentives",
      "payslips",
      "requests",
      "announcements",
      "reports",
    ],
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

export type Branch = "Delhi" | "Dehradun" | "Rudrapur";
export const BRANCHES: Branch[] = ["Delhi", "Dehradun", "Rudrapur"];

export type EmploymentType = "Full-time" | "Part-time" | "Intern" | "Consultant" | "Contract";
export type EmploymentStatus =
  | "Candidate"
  | "Offer Sent"
  | "Offer Accepted"
  | "Onboarding"
  | "Probation"
  | "Confirmed"
  | "Active"
  | "On Notice"
  | "Resigned"
  | "Terminated"
  | "Relieved"
  | "Exited";

/** Employment statuses that mean someone has left — everything else counts as currently working. */
export const INACTIVE_EMPLOYMENT_STATUSES: EmploymentStatus[] = ["Resigned", "Terminated", "Relieved", "Exited"];

export function isActiveEmploymentStatus(status: EmploymentStatus | undefined | null): boolean {
  return !status || !INACTIVE_EMPLOYMENT_STATUSES.includes(status);
}

export function isActiveEmployee(employee: Pick<Employee, "employment">): boolean {
  return isActiveEmploymentStatus(employee.employment?.employmentStatus);
}

export type AttendanceStatus = "Present" | "Absent" | "Half Day" | "Late" | "Early Leave" | "Work From Home" | "Holiday" | "Leave" | "Weekend";
export type LeaveType = "Casual Leave" | "Sick Leave";
export type LeaveStatus = "Pending" | "Approved" | "Rejected" | "Cancelled";

export type PayrollStatus =
  | "DRAFT"
  | "ATTENDANCE_LOCKED"
  | "CALCULATED"
  | "HR_REVIEW"
  | "APPROVED"
  | "FINALIZED"
  | "PAYSLIP_GENERATED"
  | "PAID";

export type IncentiveType = "fixed" | "percentage" | "slab";
export type AssetStatus = "Assigned" | "Returned" | "Damaged" | "Lost" | "Repair" | "Retired";
export type RequestStatus = "Pending" | "In Review" | "Approved" | "Rejected" | "Completed";

export interface Holiday {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  branch: Branch | "All";
  type: "National" | "Regional" | "Company";
  description?: string;
  createdAt?: string;
  createdBy?: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  employeeId: string;
  branch: Branch;
  department?: string;
  avatar?: string;
  allowedSections?: string[];
  /** Extra permissions granted by the user's custom role. */
  grantedPermissions?: string[];
}

export interface UserAccount {
  uid: string;
  employeeId: string;
  email: string;
  password: string; // Hashed or test credential
  name: string;
  role: UserRole;
  branch: Branch;
  department: string;
  avatar: string;
  status: "Active" | "Pending_Approval" | "Suspended" | "Deactivated";
  createdAt: string;
  lastLoginAt?: string;
  security?: {
    failedLoginAttempts: number;
    lockoutUntil?: string;
  };
}

export interface UserSession {
  sessionId: string;
  userId: string;
  employeeId: string;
  email: string;
  name: string;
  role: UserRole;
  branch: Branch;
  createdAt: string;
  lastActivityAt: string;
  expiresAt: string;
  deviceId?: string;
  userAgent?: string;
  ipHash?: string;
  isActive: boolean;
  revokedAt?: string;
  revocationReason?: "signed_in_from_another_device" | "user_logged_out" | "expired" | "admin_revoked";
  environment?: "development" | "production";
}

/** What the browser is told about a session: never the session ID (an httpOnly cookie), IP or user agent. */
export type PublicSession = Omit<UserSession, "sessionId" | "deviceId" | "userAgent" | "ipHash">;

export interface PersonalInfo {
  employeeId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  avatarUrl?: string;
  passportPhotoUrl?: string;
  customAvatarUrl?: string;
  avatarPreference?: "passport" | "custom";
  parentsName?: string;
  dob: string;
  gender: "Male" | "Female" | "Other";
  mobileNumber: string;
  personalEmail: string;
  workEmail: string;
  address: string;
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
}

export interface EmploymentInfo {
  dateOfJoining: string;
  department: string;
  designation: string;
  branch: Branch;
  reportingManagerId?: string;
  reportingManagerName?: string;
  employmentType: EmploymentType;
  workLocation: string;
  employmentStatus: EmploymentStatus;
  probationMonths: number;
  confirmationDate?: string;
  employeeCategory: string;
}

export interface StatutoryInfo {
  pan: string; // Sensitive (masked by default)
  aadhaar: string; // Sensitive (masked by default)
  uan: string;
  pfAccountNumber: string;
  esicNumber?: string;
  bankAccountNumber: string; // Sensitive (masked by default)
  ifscCode: string;
  bankName: string;
}

export interface SalaryComponent {
  annualCtc: number;
  monthlyCtc: number;
  netSalary?: number;
  grossSalary: number;
  basic: number;
  hra: number;
  specialAllowance: number;
  otherAllowance: number;
  employerPf: number;
  employerEsic: number;
  employeePf: number;
  professionalTax: number;
  includePf?: boolean;
  pfType?: "percentage" | "fixed";
  pfValue?: number;
  isIncentiveOnly?: boolean;
}

export interface SalaryRevisionRecord {
  id: string;
  effectiveFrom: string;
  annualCtc: number;
  monthlySalary?: number;
  netSalary?: number;
  includePf?: boolean;
  pfType?: "percentage" | "fixed";
  pfValue?: number;
  salaryBasis?: "monthly_net" | "monthly_gross" | "monthly_ctc" | "incentive_only";
  isIncentiveOnly?: boolean;
  components: SalaryComponent;
  revisionReason: string;
  updatedBy: string;
  createdAt: string;
}

export interface Employee {
  id: string;
  employeeId: string; // e.g. "EMP-0012"
  personal: PersonalInfo;
  employment: EmploymentInfo;
  statutory: StatutoryInfo;
  currentSalary: SalaryComponent;
  salaryHistory: SalaryRevisionRecord[];
  /** A placeholder created automatically for a login account that had no employee record. */
  isTemporary?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type LocationVerificationStatus =
  | "VERIFIED"
  | "OUTSIDE_RADIUS"
  | "LOW_ACCURACY"
  | "NO_OFFICE_ASSIGNED"
  | "LOCATION_DENIED"
  | "MANUAL_OVERRIDE";

export interface OfficeLocation {
  id: string;
  name: string;
  branch: Branch | string;
  latitude: number;
  longitude: number;
  allowedRadiusMeters: number;
  maxAccuracyMeters: number;
  address?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string; // YYYY-MM-DD
  checkIn?: string; // HH:mm:ss
  checkOut?: string; // HH:mm:ss (legacy/optional)
  totalWorkingHours: number;
  breakDurationMinutes: number;
  status: AttendanceStatus;
  lateArrival: boolean;
  earlyDeparture: boolean;
  overtimeHours: number;
  remarks?: string;

  // --- Location Audit Fields (Clock-In Only) ---
  checkInLatitude?: number;
  checkInLongitude?: number;
  checkInAccuracy?: number;
  checkInDistanceMeters?: number;
  checkInLocationStatus?: LocationVerificationStatus;
  checkInOfficeId?: string;
  checkInOfficeName?: string;
}

export type TimingSlotId = "timing1" | "timing2";

/** Rules that turn late arrivals into automatic half days. A profile without them only gets Late marks. */
export interface HalfDayRules {
  /** Late arrivals allowed per Monday-Saturday week; the next one (and every one after) is a Half Day. */
  weeklyLateAllowance: number;
  /** An arrival after this time ("HH:mm") is always a Half Day. */
  hardCutoffTime?: string;
}

/** A role slot ("timing1"/"timing2") or a branch-wide profile ("branch-delhi"). */
export type TimingProfileId = TimingSlotId | `branch-${Lowercase<Branch>}`;

export interface TimingProfile {
  id: TimingProfileId;
  label: string;
  startTime: string; // "09:30"
  graceMinutes: number; // 15 -> late after 09:45
  halfDayRules?: HalfDayRules;
  /**
   * "YYYY-MM-DD". Weekly late strikes only count records on or after this date, so lates judged under an
   * earlier rule do not count against this one in its first week. Used by branch profiles.
   */
  effectiveFrom?: string;
}

export interface AttendancePolicy {
  id: string;
  department: string;
  officeStartTime: string; // "10:00"
  officeEndTime: string; // "19:00"
  gracePeriodMinutes: number; // 15
  fullDayMinHours: number; // 8
  halfDayMinHours: number; // 4
  standardBreakHours: number; // 1
  /** The two timing slots roles can be assigned to. Absent on old policies; defaults are derived. */
  timingProfiles?: TimingProfile[];
  /**
   * Branch-wide timing. Everyone in the branch follows it whatever their role's slot is.
   * Absent on old policies; the Delhi default is derived in late-policy.ts.
   */
  branchTimingProfiles?: Partial<Record<Branch, TimingProfile>>;
}

export interface LeaveRecordSummary {
  casualTaken: number;
  sickTaken: number;
  totalTaken: number;
  pendingRequests: number;
}

export type LeaveBalance = LeaveRecordSummary;

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: LeaveStatus;
  appliedOn: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
}

export interface IncentiveScheme {
  id: string;
  name: string;
  type: IncentiveType;
  description: string;
  fixedRate?: number;
  percentageRate?: number;
  slabs?: { min: number; max: number; amount: number }[];
  /** Disbursal-slab scheme: hurdle = monthly salary x this (default 100). */
  hurdleMultiplier?: number;
  /** Disbursal-slab scheme: Axis Bank incentive in rupees per lakh (default 200). */
  axisRatePerLakh?: number;
  active: boolean;
}

export interface CustomerDisbursalEntry {
  id: string;
  customerName: string;
  amount: number;
  status: "Disbursed" | "Sanctioned" | "In Process" | "Rejected";
  remarks?: string;
  date: string; // YYYY-MM-DD
  /** Set on entries pulled automatically from the Login Sheet; they are read-only and never saved here. */
  source?: "login-sheet";
}

export interface BankDisbursalBreakdown {
  id: string;
  bankName: string;
  isAxisBank: boolean;
  totalAmount: number;
  customers: CustomerDisbursalEntry[];
}

export interface EmployeeLoginRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department?: string;
  branch?: Branch;
  month: string; // "YYYY-MM"
  commitment: number;
  loginCommitment?: number;
  loginsCount: number;
  submissionDate?: string; // YYYY-MM-DD
  lastLoginDate?: string; // YYYY-MM-DD
  totalDisbursal: number;
  axisBankDisbursal: number;
  otherBanksDisbursal: number;
  banks: BankDisbursalBreakdown[];
  remarks?: string;
  lastUpdatedAt: string;
  updatedBy?: string;
  /** Number of Login Sheet rows this month that feed the record (0/absent = nothing pulled in). Computed, never stored. */
  sheetRows?: number;
}

/** One row of the daily Login Sheet: a single file (customer + bank) as tracked in the Excel sheet. */
export interface LoginSheetEntry {
  id: string;
  employeeId: string; // owner of the row (who submitted the file)
  empName: string;
  customerName: string;
  panNo?: string;
  phone?: string;
  location?: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm (24h, IST)
  bankName: string;
  dsaName?: string;
  loginId?: string;
  product?: string;
  branch?: Branch;
  file?: string;
  amount: number;
  status: string; // SENT / LOGIN / APPROVED / DISBURSED / REJECT ...
  remarks?: string;
  insuranceDetails?: string;
  amount2?: number;
  createdAt: string;
  updatedAt: string;
  updatedBy?: string;
}

export interface IncentiveCalculationBreakdown {
  monthlySalary: number;
  salaryHurdle: number; // Monthly salary * 100
  totalDisbursal: number;
  isEligible: boolean; // totalIncentive > 0
  totalAxisDisbursal: number;
  eligibleAxisDisbursal: number; // Axis Bank disbursal paid at the Axis rate (after the hurdle when axisHurdleApplied)
  axisHurdleApplied?: boolean; // Axis was the only disbursal and exceeded the hurdle, so the hurdle was subtracted from it
  axisRatePerLakh: number; // 200 rs per 1,00,000
  axisIncentive: number;
  otherBanksDisbursal: number; // Disbursal from other banks apart from Axis Bank
  disbursalAfterSalary: number; // max(0, otherBanksDisbursal - salaryHurdle)
  remainingDisbursalForSlabs: number; // other banks disbursal submitted to slabs
  slabBracket: string; // "< 15L", "15L - 26L", "26L - 36L", "36L - 56L", "> 56L"
  slabRatePerLakh: number; // 0, 200, 300, 400, 500
  slabIncentive: number;
  totalIncentive: number; // axisIncentive + slabIncentive
}

export interface EmployeeIncentiveRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  month: string; // "YYYY-MM"
  schemeId: string;
  schemeName: string;
  target: number;
  achievement: number;
  eligibleAmount: number;
  incentiveAmount: number;
  status: "Pending" | "Approved" | "Rejected";
  approvedBy?: string;
  approvedDate?: string;
  payrollRunId?: string;
  calculationBreakdown?: IncentiveCalculationBreakdown;
  sourceLoginRecordId?: string;
}

export interface PayrollItemSnapshot {
  employeeId: string;
  employeeName: string;
  designation: string;
  department: string;
  bankAccountMasked: string;
  ifscCode: string;
  panMasked: string;
  // Earnings
  basic: number;
  hra: number;
  otherAllowance: number;
  overtime: number;
  incentive: number;
  bonus: number;
  grossEarnings: number;
  // Deductions
  employeePf: number;
  professionalTax: number;
  /** Total attendance-related loss: absentDays + leaveDays + 0.5 x halfDayCount. */
  lopDays: number;
  /** Total attendance-related deduction: absentAmount + leaveAmount + halfDayAmount. */
  lopAmount: number;
  // Breakdown of the above; absent on payroll runs saved before half-day/leave deductions existed.
  absentDays?: number;
  absentAmount?: number;
  /** Approved Leave days in the payroll period, deducted at the same per-day rate as an absence. */
  leaveDays?: number;
  leaveAmount?: number;
  halfDayCount?: number;
  halfDayAmount?: number;
  otherDeductions: number;
  totalDeductions: number;
  // Net
  netSalary: number;
  // Employer contributions
  employerPf: number;
  employerEsic: number;
}

export interface PayrollRun {
  id: string;
  runCode: string; // "PAY-2026-10"
  month: string; // "2026-10"
  periodLabel: string; // "October 2026"
  status: PayrollStatus;
  totalEmployees: number;
  totalGross: number;
  totalDeductions: number;
  totalNet: number;
  totalPfEmployer: number;
  items: PayrollItemSnapshot[];
  createdAt: string;
  finalizedAt?: string;
  paidAt?: string;
  approvedBy?: string;
}

export interface EmployeeDocument {
  id: string;
  employeeId: string;
  employeeName: string;
  documentType: string;
  title: string;
  fileUrl: string;
  uploadedBy: string;
  uploadDate: string;
  expiryDate?: string;
  status: "Verified" | "Pending" | "Expired";
  notes?: string;
}

export interface AssetRecord {
  id: string;
  assetTag: string; // "LAP-023"
  type: string; // "Laptop", "Monitor", "Phone", etc.
  model: string;
  serialNumber: string;
  assignedToEmployeeId?: string;
  assignedToName?: string;
  issuedDate?: string;
  status: AssetStatus;
  notes?: string;
}

export interface EmployeeRequestItem {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  requestType: "Salary Certificate" | "Experience Letter" | "Address Change" | "Bank Account Change" | "Equipment" | "HR Clarification" | "Other";
  subject: string;
  details: string;
  status: RequestStatus;
  createdAt: string;
  resolutionNotes?: string;
  resolvedBy?: string;
  resolvedAt?: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  description: string;
  targetAudience: "All" | "Engineering" | "Sales" | "Operations" | "HR";
  priority: "High" | "Normal";
  publishDate: string;
  expiryDate?: string;
  publishedBy: string;
}

export interface AuditLogItem {
  id: string;
  who: string;
  role: string;
  action: string;
  employeeId?: string;
  employeeName?: string;
  details: string;
  timestamp: string;
}

// ----------------- ONBOARDING & LIFECYCLE -----------------

export type OnboardingCategory = "documentation" | "statutory" | "compliance" | "it_setup" | "account";

export interface OnboardingChecklistItem {
  key: string;
  label: string;
  category: OnboardingCategory;
  required: boolean;
  completed: boolean;
  completedAt?: string;
  completedBy?: string;
  verified: boolean;
  verifiedAt?: string;
  verifiedBy?: string;
  notes?: string;
  documentUrl?: string;
}

export interface KycDocumentItem {
  type: string;
  title: string;
  fileUrl: string;
  publicId?: string;
  fileSize?: number;
  uploadedAt: string;
  verified: boolean;
  verifiedAt?: string;
  verifiedBy?: string;
  notes?: string;
}

export interface OnboardingRecord {
  id: string;
  userId?: string;
  employeeId?: string;
  candidateName: string;
  email: string;
  phone: string;
  branch: Branch;
  department: string;
  designation: string;
  joiningDate: string;
  lifecycleStatus: EmploymentStatus;
  status: "Pending" | "In Progress" | "Completed" | "Rejected";
  progressPercentage: number;
  checklist: OnboardingChecklistItem[];
  assignedHrName: string;
  annualCtc?: number;
  notes?: string;
  selfRegistered?: boolean;
  kycDocuments?: KycDocumentItem[];
  personalDetails?: {
    dob?: string;
    gender?: "Male" | "Female" | "Other";
    parentsName?: string;
    currentAddress?: string;
    permanentAddress?: string;
    emergencyContact?: {
      name: string;
      relationship: string;
      phone: string;
    };
  };
  statutoryDetails?: {
    pan?: string;
    aadhaar?: string;
    bankAccountNumber?: string;
    ifscCode?: string;
    bankName?: string;
  };
  rejectionReason?: string;
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export const STANDARD_ONBOARDING_CHECKLIST: Omit<OnboardingChecklistItem, "completed" | "verified">[] = [
  { key: "pan_card", label: "PAN Card Verification", category: "statutory", required: true },
  { key: "aadhaar_card", label: "Aadhaar Card Verification", category: "statutory", required: true },
  { key: "bank_details", label: "Bank Account & Details Verification", category: "statutory", required: true },
  { key: "photograph", label: "Passport Size Photograph", category: "documentation", required: true },
];

export const LIFECYCLE_STAGES: { status: EmploymentStatus; label: string; step: number; description: string }[] = [
  { status: "Candidate", label: "Candidate", step: 1, description: "Interviewing & background evaluation" },
  { status: "Offer Sent", label: "Offer Sent", step: 2, description: "Formal offer letter dispatched" },
  { status: "Offer Accepted", label: "Offer Accepted", step: 3, description: "Candidate signed acceptance" },
  { status: "Onboarding", label: "Onboarding", step: 4, description: "Checklist & document verification" },
  { status: "Active", label: "Active (Full-time)", step: 5, description: "Full-time operational workforce member" },
  { status: "Confirmed", label: "Confirmed", step: 6, description: "Confirmed full-time staff member" },
  { status: "On Notice", label: "On Notice", step: 7, description: "Serving formal notice period" },
  { status: "Resigned", label: "Resigned", step: 8, description: "Voluntary resignation processed" },
  { status: "Terminated", label: "Terminated", step: 9, description: "Employment terminated" },
  { status: "Exited", label: "Exited", step: 10, description: "Full & Final settlement completed" },
];

export interface RegistrationDraft {
  candidateName: string;
  email: string;
  phone: string;
  branch: Branch;
  currentStep: number;
  highestStep: number;
  otpVerified: boolean;
  personalDetails: {
    dob: string;
    gender: "Male" | "Female" | "Other";
    parentsName: string;
    currentAddress: string;
    permanentAddress: string;
    emergencyName: string;
    emergencyRelation: string;
    emergencyPhone: string;
  };
  statutoryDetails: {
    panNumber: string;
    aadhaarNumber: string;
    bankName: string;
    bankAccountNumber: string;
    ifscCode: string;
  };
  kycDocuments: Record<
    string,
    {
      type: "pan_card" | "aadhaar_card" | "cancelled_cheque" | "photograph";
      title: string;
      fileUrl: string;
      publicId?: string;
      fileSize?: number;
      formattedSize?: string;
      uploadedAt: string;
    }
  >;
  lastSavedAt: string;
}


