
// Declare global for jsPDF and QRCode loaded via CDN
declare global {
  interface Window {
    jspdf: any;
    QRCode: any;
  }
}

export const APP_VERSION = '3.2.0-Enterprise-ID';

export enum Role {
  SUPERADMIN = 'SUPERADMIN',
  ADMIN = 'ADMIN',
  SUPERVISOR = 'SUPERVISOR',
  EMPLOYEE = 'EMPLOYEE'
}

export enum LoanStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  PAID = 'PAID',
  CANCELLED = 'CANCELLED'
}

export enum InterestMethod {
  SIMPLE = 'SIMPLE',     // Flat Percentage: P + (P * R%)
  COMPOUND = 'COMPOUND'  // Monthly Compounding (1 yr basis)
}

// --- PPh 21 & Payroll Components ---
export enum PTKPStatus {
  TK0 = 'TK/0', TK1 = 'TK/1', TK2 = 'TK/2', TK3 = 'TK/3',
  K0 = 'K/0', K1 = 'K/1', K2 = 'K/2', K3 = 'K/3'
}

export enum TaxMethod {
  GROSS = 'GROSS',         // Employee pays tax
  NET = 'NET',             // Company pays tax (Tax allowance = Tax)
  GROSS_UP = 'GROSS_UP'    // Company gives allowance to cover tax
}

export enum Division {
  MANAGEMENT = 'Management',
  HR_GA = 'HR & GA',
  ENGINEERING = 'Teknik/Network',
  NOC = 'NOC',
  MARKETING = 'Marketing',
  FIELD_OPS = 'Lapangan/Teknisi',
  FINANCE = 'Keuangan'
}

export interface SalaryComponent {
  id: string;
  name: string; // e.g., Tunjangan Jabatan, Tunjangan Makan
  amount: number;
  isTaxable: boolean;
  type: 'ALLOWANCE' | 'DEDUCTION';
}

export interface SalaryHistory {
  id: string;
  date: string;
  action: 'HIRE' | 'PROMOTION' | 'INCREMENT' | 'DEMOTION' | 'ADJUSTMENT';
  previousSalary: number;
  newSalary: number;
  notes: string;
  changedBy: string;
}

// --- Documents ---
export interface EmployeeDocument {
  id: string;
  name: string; // KTP, NPWP, Contract
  type: 'IMAGE' | 'PDF';
  uploadedAt: string;
  hasFile: boolean; 
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export interface User {
  id: string;
  name: string;
  role: Role;
  division: Division;
  position: string;
  joinDate: string;
  
  // Finance Info
  baseSalary: number;
  bankName?: string;
  bankAccount?: string;
  npwp?: string;
  ptkpStatus: PTKPStatus;
  taxMethod: TaxMethod;
  fixedAllowances: SalaryComponent[]; // Tunjangan Tetap

  email: string;
  phone?: string;
  
  documents: EmployeeDocument[];
  salaryHistory: SalaryHistory[];
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  month: string; // YYYY-MM
  
  // Granular Attendance
  workingDays: number;      // Total days scheduled
  presentDays: number;      // Hadir
  sickDays: number;         // Sakit (With letter) - usually paid
  permissionDays: number;   // Izin - usually unpaid or deducted
  alphaDays: number;        // Alfa - deducted heavily
  absentDays: number;       // Calculated total absent
  
  // Overtime & Shifts
  overtimeHours: number;    // Jam Lembur Total
  lateArrivals: number;     // Count of lateness
  shiftNightCount: number;  // Shift Malam (Insentif)
  fieldTasks: number;       // Tugas Lapangan (Insentif ISP)
}

export interface OvertimeRequest {
  id: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  duration: number; // in Hours
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  processedAt?: string;
}

export interface LoanType {
  id: string;
  name: string;
  interestRate: number; 
  calculationMethod: InterestMethod;
  description: string;
  isDisabled?: boolean;
}

export interface Loan {
  id: string;
  applicationId: string;
  employeeId: string;
  principalAmount: number;
  totalAmount: number;
  remainingAmount: number;
  monthlyInstallment: number;
  loanTypeId: string;
  loanTypeName: string;
  interestRate: number;
  calculationMethod: InterestMethod;
  reason: string;
  status: LoanStatus;
  createdAt: string;
}

export interface PayslipItem {
  employeeId: string;
  employeeName: string;
  division: string;
  ptkp: string;

  // Income
  baseSalary: number;
  fixedAllowancesAmount: number; // Total Tunjangan
  overtimeAmount: number;        // Uang Lembur
  shiftIncentive: number;        // Insentif Shift
  fieldIncentive: number;        // Insentif Lapangan
  bonusAmount: number;           // THR/Bonus

  // Gross
  grossIncome: number;

  // Deductions
  taxPPh21: number;              // Pajak
  absenceDeduction: number;      // Potongan Absen/Alfa
  loanDeduction: number;
  bpjsDeduction: number;         // BPJS (Simulated)
  
  // Net
  finalSalary: number;
  loanRemainingAfter: number;
  
  // Meta
  workingDays: number;
  absentDays: number;
  attendanceDetail: string;      // "H:20 S:1 I:0 A:1"
  
  // Status
  isTransfered?: boolean;
  transferDate?: string;
}

export interface PayrollRun {
  id: string;
  month: string; // YYYY-MM
  isClosed: boolean;
  slips: PayslipItem[];
  closedAt?: string;
  aiAnalysis?: string;
  closedBy?: string;
  totalPayout: number;
  totalTax: number;
  transferStatus?: 'PENDING' | 'PARTIAL' | 'COMPLETED';
}

export interface Notification {
  id: string;
  userId: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  date: string;
  isRead: boolean;
  category: 'LOAN_UPDATE' | 'REMINDER' | 'SYSTEM' | 'PAYROLL'; 
}

export interface AuditLog {
  id: string;
  action: string;
  details: string;
  userId: string;
  timestamp: string;
}

export interface BCASettings {
  isEnabled: boolean;
  corporateId: string;
  clientId: string;
  clientSecret: string;
  apiKey: string;
}

export interface CompanySettings {
  name: string;
  address: string;
  phone: string;
  logoUrl?: string;
  umrAmount: number;            // UMR Reference
  bpjsRate: number;             // % Employee share
  overtimeRate: number;         // Hourly divisor (usually 173)
  overtimeMultiplierFirst: number; // 1.5x
  overtimeMultiplierNext: number;  // 2x
  nightShiftIncentive: number;  // Per shift
  fieldTaskIncentive: number;   // Per task
  bcaSettings?: BCASettings;    // BCA Integration
}

export interface AppState {
  version: string;
  company: CompanySettings;
  ptkpRates: Record<string, number>; // Configurable PTKP
  allowanceTemplates: SalaryComponent[]; // Global Allowances
  currentUser: User | null;
  users: User[];
  attendance: AttendanceRecord[];
  overtimeRequests: OvertimeRequest[]; // New field
  loans: Loan[];
  loanTypes: LoanType[];
  payrolls: PayrollRun[];
  notifications: Notification[];
  auditLogs: AuditLog[];
}
