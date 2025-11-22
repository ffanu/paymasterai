
import { Role, User, Loan, AttendanceRecord, PayrollRun, LoanStatus, Notification, LoanType, InterestMethod, CompanySettings, PTKPStatus, TaxMethod, Division, SalaryComponent } from './types';

export const DEFAULT_COMPANY: CompanySettings = {
  name: "PT. IndoNet Fiber Optic",
  address: "Jl. Jend. Sudirman Kav. 52-53, Jakarta Selatan",
  phone: "(021) 555-0199",
  umrAmount: 5067381, // UMP Jakarta 2024 approx
  bpjsRate: 3, // 2% JP + 1% Kesehatan (Employee Share sim)
  overtimeRate: 173,
  overtimeMultiplierFirst: 1.5,
  overtimeMultiplierNext: 2.0,
  nightShiftIncentive: 50000,
  fieldTaskIncentive: 25000
};

// PTKP 2024 Standards (Annual) - Initial State
export const INITIAL_PTKP_RATES: Record<string, number> = {
  'TK/0': 54000000,
  'TK/1': 58500000,
  'TK/2': 63000000,
  'TK/3': 67500000,
  'K/0': 58500000,
  'K/1': 63000000,
  'K/2': 67500000,
  'K/3': 72000000
};

export const INITIAL_ALLOWANCE_TEMPLATES: SalaryComponent[] = [
  { id: 'at1', name: 'Tunjangan Makan', amount: 500000, isTaxable: true, type: 'ALLOWANCE' },
  { id: 'at2', name: 'Tunjangan Transport', amount: 750000, isTaxable: true, type: 'ALLOWANCE' },
  { id: 'at3', name: 'Tunjangan Jabatan', amount: 2000000, isTaxable: true, type: 'ALLOWANCE' },
  { id: 'at4', name: 'Tunjangan Komunikasi', amount: 200000, isTaxable: false, type: 'ALLOWANCE' }
];

export const INITIAL_USERS: User[] = [
  { 
    id: 'u1', 
    name: 'Budi Santoso', 
    role: Role.SUPERADMIN, 
    division: Division.MANAGEMENT,
    position: 'Direktur Utama',
    joinDate: '2020-01-01',
    baseSalary: 25000000, 
    email: 'budi@indonet.co.id', 
    ptkpStatus: PTKPStatus.K2,
    taxMethod: TaxMethod.GROSS,
    fixedAllowances: [
      { id: 'sa1', name: 'Tunjangan Jabatan', amount: 5000000, isTaxable: true, type: 'ALLOWANCE' }
    ],
    documents: [],
    salaryHistory: []
  },
  { 
    id: 'u2', 
    name: 'Siti Admin', 
    role: Role.ADMIN, 
    division: Division.HR_GA,
    position: 'HR Manager',
    joinDate: '2021-03-15',
    baseSalary: 12000000, 
    email: 'siti@indonet.co.id',
    ptkpStatus: PTKPStatus.TK0,
    taxMethod: TaxMethod.GROSS,
    fixedAllowances: [
       { id: 'sa2', name: 'Tunjangan Transport', amount: 1000000, isTaxable: true, type: 'ALLOWANCE' }
    ],
    documents: [],
    salaryHistory: []
  },
  { 
    id: 'u3', 
    name: 'Rian Teknisi', 
    role: Role.EMPLOYEE, 
    division: Division.FIELD_OPS,
    position: 'Teknisi Fiber',
    joinDate: '2022-06-01',
    baseSalary: 5500000, 
    email: 'rian@indonet.co.id',
    ptkpStatus: PTKPStatus.K1,
    taxMethod: TaxMethod.NET,
    fixedAllowances: [],
    documents: [],
    salaryHistory: []
  },
  { 
    id: 'u4', 
    name: 'Dina NOC', 
    role: Role.EMPLOYEE, 
    division: Division.NOC,
    position: 'NOC Staff',
    joinDate: '2023-01-10',
    baseSalary: 6000000, 
    email: 'dina@indonet.co.id',
    ptkpStatus: PTKPStatus.TK0,
    taxMethod: TaxMethod.GROSS,
    fixedAllowances: [],
    documents: [],
    salaryHistory: []
  }
];

export const INITIAL_LOAN_TYPES: LoanType[] = [
  { id: 'lt1', name: 'Pinjaman Pribadi', interestRate: 5, calculationMethod: InterestMethod.SIMPLE, description: 'Pinjaman standar (Bunga Tetap 5%).', isDisabled: false },
  { id: 'lt2', name: 'Darurat Medis', interestRate: 0, calculationMethod: InterestMethod.SIMPLE, description: 'Tanpa bunga untuk darurat medis.', isDisabled: false },
  { id: 'lt3', name: 'KPR / Perumahan', interestRate: 3.5, calculationMethod: InterestMethod.COMPOUND, description: 'Bunga majemuk untuk perumahan.', isDisabled: false },
];

export const INITIAL_LOANS: Loan[] = [
  {
    id: 'l1',
    applicationId: 'LN-839201',
    employeeId: 'u3',
    principalAmount: 2000000,
    totalAmount: 2000000, 
    remainingAmount: 1500000,
    monthlyInstallment: 500000,
    loanTypeId: 'lt2',
    loanTypeName: 'Darurat Medis',
    interestRate: 0,
    calculationMethod: InterestMethod.SIMPLE,
    reason: 'Biaya Rumah Sakit',
    status: LoanStatus.APPROVED,
    createdAt: '2023-10-15T10:00:00Z'
  },
  {
    id: 'l2',
    applicationId: 'LN-REQ-001',
    employeeId: 'u3',
    principalAmount: 5000000,
    totalAmount: 5250000, // 5% interest
    remainingAmount: 5250000,
    monthlyInstallment: 0,
    loanTypeId: 'lt1',
    loanTypeName: 'Pinjaman Pribadi',
    interestRate: 5,
    calculationMethod: InterestMethod.SIMPLE,
    reason: 'Kebutuhan renovasi rumah',
    status: LoanStatus.PENDING,
    createdAt: new Date().toISOString()
  }
];

export const INITIAL_ATTENDANCE: AttendanceRecord[] = [];
export const INITIAL_PAYROLLS: PayrollRun[] = [];
export const INITIAL_NOTIFICATIONS: Notification[] = [];

export const DEFAULT_WORKING_DAYS = 22;
