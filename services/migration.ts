
import { AppState, InterestMethod, Role, PTKPStatus, TaxMethod, Division } from '../types';
import { INITIAL_USERS, INITIAL_LOANS, INITIAL_LOAN_TYPES, INITIAL_ATTENDANCE, INITIAL_PAYROLLS, INITIAL_NOTIFICATIONS, DEFAULT_COMPANY, INITIAL_PTKP_RATES, INITIAL_ALLOWANCE_TEMPLATES, INITIAL_OVERTIME_REQUESTS } from '../constants';

const INITIAL_STATE: AppState = {
  version: '3.2.0-Enterprise-ID',
  company: DEFAULT_COMPANY,
  ptkpRates: INITIAL_PTKP_RATES,
  allowanceTemplates: INITIAL_ALLOWANCE_TEMPLATES,
  currentUser: null,
  users: INITIAL_USERS,
  attendance: INITIAL_ATTENDANCE,
  loans: INITIAL_LOANS,
  loanTypes: INITIAL_LOAN_TYPES,
  payrolls: INITIAL_PAYROLLS,
  notifications: INITIAL_NOTIFICATIONS,
  overtimeRequests: INITIAL_OVERTIME_REQUESTS,
  auditLogs: []
};

export const migrateState = (savedState: any): AppState => {
  if (!savedState) return { ...INITIAL_STATE };

  let state = { ...savedState };

  // 1. Ensure Version is updated
  state.version = '3.2.0-Enterprise-ID';

  // 2. Add Audit Logs if missing
  if (!state.auditLogs || !Array.isArray(state.auditLogs)) state.auditLogs = [];

  // 3. Ensure PTKP Rates exist (Critical for Settings Page)
  if (!state.ptkpRates) {
    state.ptkpRates = { ...INITIAL_PTKP_RATES };
  }

  // 4. Ensure Company Settings are complete
  if (!state.company) {
    state.company = { ...DEFAULT_COMPANY };
  } else {
    state.company = { ...DEFAULT_COMPANY, ...state.company };
    // Backfill BCA Settings if missing
    if (!state.company.bcaSettings) {
      state.company.bcaSettings = {
        isEnabled: false,
        corporateId: '',
        clientId: '',
        clientSecret: '',
        apiKey: ''
      };
    }
  }

  // 5. Ensure Allowance Templates exist and is Array
  if (!state.allowanceTemplates || !Array.isArray(state.allowanceTemplates)) {
    state.allowanceTemplates = [...INITIAL_ALLOWANCE_TEMPLATES];
  }

  // 6. Migrate Users (Backfill new fields)
  if (state.users && Array.isArray(state.users)) {
    state.users = state.users.map((u: any) => ({
      ...u,
      division: u.division || Division.HR_GA,
      ptkpStatus: u.ptkpStatus || PTKPStatus.TK0,
      taxMethod: u.taxMethod || TaxMethod.GROSS,
      fixedAllowances: Array.isArray(u.fixedAllowances) ? u.fixedAllowances : [],
      salaryHistory: Array.isArray(u.salaryHistory) ? u.salaryHistory : [],
      documents: Array.isArray(u.documents) ? u.documents : [],
      baseSalary: Number(u.baseSalary) || 0,
      bankName: u.bankName || '',
      bankAccount: u.bankAccount || ''
    }));
  } else {
    state.users = INITIAL_USERS;
  }

  // 7. Migrate Loan Types
  if (!state.loanTypes || !Array.isArray(state.loanTypes)) {
    state.loanTypes = INITIAL_LOAN_TYPES;
  } else {
    state.loanTypes = state.loanTypes.map((lt: any) => ({
      ...lt,
      isDisabled: lt.isDisabled ?? false,
      calculationMethod: lt.calculationMethod ?? InterestMethod.SIMPLE
    }));
    
    if (!state.loanTypes.some((lt: any) => lt.id === 'legacy-general')) {
      state.loanTypes.push({
        id: 'legacy-general',
        name: 'General Loan',
        interestRate: 0,
        calculationMethod: InterestMethod.SIMPLE,
        description: 'Auto-generated for legacy loans',
        isDisabled: false
      });
    }
  }

  // 8. Migrate Loans
  if (state.loans && Array.isArray(state.loans)) {
    state.loans = state.loans.map((l: any) => ({
      ...l,
      principalAmount: l.principalAmount ?? l.totalAmount,
      loanTypeId: l.loanTypeId ?? 'legacy-general',
      loanTypeName: l.loanTypeName ?? 'General Loan',
      interestRate: l.interestRate ?? 0,
      calculationMethod: l.calculationMethod ?? InterestMethod.SIMPLE,
      applicationId: l.applicationId || `LN-LEGACY-${Math.floor(Math.random()*10000)}`,
      monthlyInstallment: l.monthlyInstallment || 0 // Prevent NaN
    }));
  } else {
    state.loans = INITIAL_LOANS;
  }

  // 9. Defaults for other collections
  if (!state.attendance || !Array.isArray(state.attendance)) state.attendance = INITIAL_ATTENDANCE;
  if (!state.payrolls || !Array.isArray(state.payrolls)) state.payrolls = INITIAL_PAYROLLS;
  if (!state.notifications || !Array.isArray(state.notifications)) state.notifications = INITIAL_NOTIFICATIONS;

  // 10. Fix Attendance Records structure
  state.attendance = state.attendance.map((a: any) => ({
      ...a,
      sickDays: a.sickDays || 0,
      permissionDays: a.permissionDays || 0,
      alphaDays: a.alphaDays || 0,
      overtimeHours: a.overtimeHours || 0,
      shiftNightCount: a.shiftNightCount || 0,
      fieldTasks: a.fieldTasks || 0
  }));

  // 11. Backfill Overtime Requests
  if (!state.overtimeRequests || !Array.isArray(state.overtimeRequests)) {
      state.overtimeRequests = [...INITIAL_OVERTIME_REQUESTS];
  }

  return state;
};
