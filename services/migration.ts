
import { AppState, InterestMethod, Role, PTKPStatus, TaxMethod, Division } from '../types';
import { INITIAL_USERS, INITIAL_LOANS, INITIAL_LOAN_TYPES, INITIAL_ATTENDANCE, INITIAL_PAYROLLS, INITIAL_NOTIFICATIONS, DEFAULT_COMPANY, INITIAL_PTKP_RATES, INITIAL_ALLOWANCE_TEMPLATES } from '../constants';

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
  auditLogs: []
};

export const migrateState = (savedState: any): AppState => {
  if (!savedState) return { ...INITIAL_STATE };

  let state = { ...savedState };

  // 1. Ensure Version is updated
  state.version = '3.2.0-Enterprise-ID';

  // 2. Add Audit Logs if missing
  if (!state.auditLogs) state.auditLogs = [];

  // 3. Ensure PTKP Rates exist (Critical for Settings Page)
  if (!state.ptkpRates) {
    state.ptkpRates = { ...INITIAL_PTKP_RATES };
  }

  // 4. Ensure Company Settings are complete (Overtime multipliers, etc)
  if (!state.company) {
    state.company = { ...DEFAULT_COMPANY };
  } else {
    // Merge to ensure new fields like overtimeMultiplierFirst exist
    state.company = { ...DEFAULT_COMPANY, ...state.company };
  }

  // 5. Ensure Allowance Templates exist
  if (!state.allowanceTemplates) {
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
      baseSalary: Number(u.baseSalary) || 0
    }));
  } else {
    state.users = INITIAL_USERS;
  }

  // 7. Migrate Loan Types
  if (!state.loanTypes) {
    state.loanTypes = INITIAL_LOAN_TYPES;
  } else {
    state.loanTypes = state.loanTypes.map((lt: any) => ({
      ...lt,
      isDisabled: lt.isDisabled ?? false,
      calculationMethod: lt.calculationMethod ?? InterestMethod.SIMPLE
    }));
    
    // Ensure legacy type exists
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
  if (state.loans) {
    state.loans = state.loans.map((l: any) => ({
      ...l,
      principalAmount: l.principalAmount ?? l.totalAmount,
      loanTypeId: l.loanTypeId ?? 'legacy-general',
      loanTypeName: l.loanTypeName ?? 'General Loan',
      interestRate: l.interestRate ?? 0,
      calculationMethod: l.calculationMethod ?? InterestMethod.SIMPLE,
      applicationId: l.applicationId || `LN-LEGACY-${Math.floor(Math.random()*10000)}`
    }));
  } else {
    state.loans = INITIAL_LOANS;
  }

  // 9. Defaults for others
  if (!state.attendance) state.attendance = INITIAL_ATTENDANCE;
  if (!state.payrolls) state.payrolls = INITIAL_PAYROLLS;
  if (!state.notifications) state.notifications = INITIAL_NOTIFICATIONS;

  return state;
};
