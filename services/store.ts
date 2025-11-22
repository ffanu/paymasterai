
import { useState, useEffect, useCallback, createContext, useContext } from 'react';
import { 
  AppState, User, AttendanceRecord, Loan, PayrollRun, Role, 
  PayslipItem, LoanStatus, Notification, LoanType, InterestMethod, AuditLog, CompanySettings, SalaryHistory, SalaryComponent 
} from '../types';
import { encryptStorage, decryptStorage } from './security';
import { migrateState } from './migration';
import { INITIAL_USERS, INITIAL_LOANS, INITIAL_LOAN_TYPES, INITIAL_ATTENDANCE, INITIAL_PAYROLLS, INITIAL_NOTIFICATIONS, DEFAULT_COMPANY, INITIAL_PTKP_RATES, INITIAL_ALLOWANCE_TEMPLATES } from '../constants';
import { calculateEmployeePayslip } from './finance';

const STORAGE_KEY = 'paymaster_secure_v3';

const DEFAULT_STATE: AppState = {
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

interface StoreContextType extends AppState {
  isReady: boolean;
  login: (userId: string) => void;
  logout: () => void;
  addAuditLog: (action: string, details: string) => void;
  
  // Settings
  updateCompanySettings: (settings: CompanySettings) => void;
  updatePTKPRates: (rates: Record<string, number>) => void;
  backupData: () => Promise<void>;
  restoreData: (file: File) => Promise<void>;
  
  // Allowance Templates
  addAllowanceTemplate: (template: Omit<SalaryComponent, 'id'>) => void;
  deleteAllowanceTemplate: (id: string) => void;

  // User Management
  updateUserRole: (userId: string, role: Role) => void;
  updateUserDetails: (userId: string, data: Partial<User>) => void;
  addSalaryHistory: (userId: string, record: SalaryHistory) => void;

  // Actions
  updateAttendance: (record: AttendanceRecord) => void;
  bulkUpdateAttendance: (records: AttendanceRecord[]) => void;
  importAttendance: (records: Partial<AttendanceRecord>[]) => void;
  
  // Loans & Payroll
  addLoanType: (type: Omit<LoanType, 'id'>) => void;
  deleteLoanType: (id: string) => void;
  bulkDeleteLoanTypes: (ids: string[]) => void;
  bulkToggleLoanTypeStatus: (ids: string[], isDisabled: boolean) => void;
  requestLoan: (data: any) => void;
  updateLoan: (id: string, data: any) => void;
  cancelLoan: (id: string) => void;
  approveLoan: (id: string, installment: number) => void;
  rejectLoan: (id: string) => void;
  calculatePayrollDraft: (month: string) => PayslipItem[];
  closePayroll: (month: string, slips: PayslipItem[]) => void;
  savePayrollAnalysis: (month: string, analysis: string) => void;
  
  // Notifications
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
}

export const StoreContext = createContext<StoreContextType | null>(null);

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used within StoreProvider");
  return context;
};

export const useAppStore = () => {
  const [state, setState] = useState<AppState>(DEFAULT_STATE);
  const [isReady, setIsReady] = useState(false);

  // Load
  useEffect(() => {
    const initStore = async () => {
      const savedCipher = localStorage.getItem(STORAGE_KEY);
      if (savedCipher) {
        try {
          const decryptedData = await decryptStorage(savedCipher);
          const migrated = migrateState(decryptedData || null);
          setState(migrated);
        } catch (e) {
           setState(migrateState(null));
        }
      } else {
        setState(migrateState(null));
      }
      setIsReady(true);
    };
    initStore();
  }, []);

  // Save
  useEffect(() => {
    if (!isReady) return;
    const saveStore = async () => {
      const cipher = await encryptStorage(state);
      if (cipher) localStorage.setItem(STORAGE_KEY, cipher);
    };
    saveStore();
  }, [state, isReady]);

  const addAuditLog = useCallback((action: string, details: string) => {
    setState(prev => {
      if (!prev.currentUser) return prev;
      const newLog: AuditLog = {
        id: `log-${Date.now()}`,
        userId: prev.currentUser.id,
        action,
        details,
        timestamp: new Date().toISOString()
      };
      return { ...prev, auditLogs: [newLog, ...prev.auditLogs].slice(0, 200) };
    });
  }, []);

  // --- Settings ---
  const updateCompanySettings = useCallback((settings: CompanySettings) => {
      setState(prev => ({ ...prev, company: settings }));
      addAuditLog('UPDATE_SETTINGS', 'Company settings updated');
  }, [addAuditLog]);

  const updatePTKPRates = useCallback((rates: Record<string, number>) => {
      setState(prev => ({ ...prev, ptkpRates: rates }));
      addAuditLog('UPDATE_PTKP', 'PTKP Rates updated');
  }, [addAuditLog]);
  
  const addAllowanceTemplate = useCallback((template: Omit<SalaryComponent, 'id'>) => {
      setState(prev => ({
          ...prev,
          allowanceTemplates: [...prev.allowanceTemplates, { ...template, id: `at-${Date.now()}` }]
      }));
  }, []);

  const deleteAllowanceTemplate = useCallback((id: string) => {
      setState(prev => ({
          ...prev,
          allowanceTemplates: prev.allowanceTemplates.filter(t => t.id !== id)
      }));
  }, []);

  const backupData = useCallback(async () => {
      const dataStr = await encryptStorage(state); // Export encrypted
      const blob = new Blob([dataStr], { type: "text/plain" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `PAYMASTER_BACKUP_${new Date().toISOString().slice(0,10)}.enc`;
      a.click();
      addAuditLog('SYSTEM_BACKUP', 'Encrypted backup generated');
  }, [state, addAuditLog]);

  const restoreData = useCallback(async (file: File) => {
      const text = await file.text();
      try {
          const decrypted = await decryptStorage(text);
          if (!decrypted || !decrypted.version) throw new Error("Invalid backup");
          const migrated = migrateState(decrypted);
          setState(migrated);
          addAuditLog('SYSTEM_RESTORE', 'System restored from backup');
          setTimeout(() => window.location.reload(), 500);
      } catch (e) {
          alert("Restore Failed. Invalid key or file.");
      }
  }, [addAuditLog]);

  // --- Auth ---
  const login = useCallback((userId: string) => {
    const user = state.users.find(u => u.id === userId);
    if (user) {
      setState(prev => ({ ...prev, currentUser: user }));
      addAuditLog('LOGIN', `User ${user.name} logged in`);
    }
  }, [state.users, addAuditLog]);

  const logout = useCallback(() => {
    addAuditLog('LOGOUT', `User logged out`);
    setState(prev => ({ ...prev, currentUser: null }));
  }, [addAuditLog]);

  // --- Users ---
  const updateUserRole = useCallback((userId: string, role: Role) => {
    setState(prev => ({
      ...prev,
      users: prev.users.map(u => u.id === userId ? { ...u, role } : u)
    }));
    addAuditLog('UPDATE_ROLE', `Updated user ${userId} role to ${role}`);
  }, [addAuditLog]);

  const updateUserDetails = useCallback((userId: string, data: Partial<User>) => {
    setState(prev => ({
      ...prev,
      users: prev.users.map(u => u.id === userId ? { ...u, ...data } : u)
    }));
    addAuditLog('UPDATE_USER', `Updated details for user ${userId}`);
  }, [addAuditLog]);

  const addSalaryHistory = useCallback((userId: string, record: SalaryHistory) => {
    setState(prev => ({
      ...prev,
      users: prev.users.map(u => u.id === userId ? { ...u, salaryHistory: [record, ...u.salaryHistory] } : u)
    }));
  }, []);

  // --- Attendance ---
  const updateAttendance = useCallback((record: AttendanceRecord) => {
    let blocked = false;
    setState(prev => {
      const isLocked = prev.payrolls.some(p => p.month === record.month && p.isClosed);
      if (isLocked) { blocked = true; return prev; }
      const existingIdx = prev.attendance.findIndex(a => a.employeeId === record.employeeId && a.month === record.month);
      const newAttendance = [...prev.attendance];
      if (existingIdx >= 0) newAttendance[existingIdx] = record;
      else newAttendance.push(record);
      return { ...prev, attendance: newAttendance };
    });
    if (blocked) addAuditLog('UPDATE_BLOCKED', `Update blocked for ${record.month}`);
  }, [addAuditLog]);

  const bulkUpdateAttendance = useCallback((records: AttendanceRecord[]) => {
    if (records.length === 0) return;
    const month = records[0].month;
    let blocked = false;
    setState(prev => {
      const isLocked = prev.payrolls.some(p => p.month === month && p.isClosed);
      if (isLocked) { blocked = true; return prev; }
      const newAttendance = [...prev.attendance];
      records.forEach(record => {
        const existingIdx = newAttendance.findIndex(a => a.employeeId === record.employeeId && a.month === record.month);
        if (existingIdx >= 0) newAttendance[existingIdx] = record;
        else newAttendance.push(record);
      });
      return { ...prev, attendance: newAttendance };
    });
    if (!blocked) addAuditLog('BULK_ATTENDANCE', `Updated ${records.length} records`);
  }, [addAuditLog]);

  const importAttendance = useCallback((records: Partial<AttendanceRecord>[]) => {
      // Simplified
  }, []);

  // --- Loans ---
  const addLoanType = useCallback((type: Omit<LoanType, 'id'>) => {
    setState(prev => ({ ...prev, loanTypes: [...prev.loanTypes, { ...type, id: `lt-${Date.now()}`, isDisabled: false }] }));
  }, []);
  const deleteLoanType = useCallback((id: string) => {
    setState(prev => ({ ...prev, loanTypes: prev.loanTypes.filter(lt => lt.id !== id) }));
  }, []);
  const bulkDeleteLoanTypes = useCallback((ids: string[]) => {
    setState(prev => ({ ...prev, loanTypes: prev.loanTypes.filter(lt => !ids.includes(lt.id)) }));
  }, []);
  const bulkToggleLoanTypeStatus = useCallback((ids: string[], isDisabled: boolean) => {
    setState(prev => ({ ...prev, loanTypes: prev.loanTypes.map(lt => ids.includes(lt.id) ? { ...lt, isDisabled } : lt) }));
  }, []);
  const requestLoan = useCallback((data: any) => {
    setState(prev => {
      const lt = prev.loanTypes.find(t => t.id === data.loanTypeId);
      const rate = lt ? lt.interestRate : 0;
      let total = data.principalAmount;
      if (lt?.calculationMethod === InterestMethod.COMPOUND) {
         total = data.principalAmount * Math.pow((1 + rate/100/12), 12);
      } else {
         total = data.principalAmount + (data.principalAmount * rate / 100);
      }
      const newLoan: Loan = {
        id: `l${Date.now()}`,
        applicationId: data.applicationId,
        employeeId: data.employeeId,
        principalAmount: data.principalAmount,
        totalAmount: total,
        remainingAmount: total,
        loanTypeId: data.loanTypeId,
        loanTypeName: lt?.name || 'Custom',
        interestRate: rate,
        calculationMethod: lt?.calculationMethod || InterestMethod.SIMPLE,
        monthlyInstallment: 0,
        reason: data.reason,
        status: LoanStatus.PENDING,
        createdAt: new Date().toISOString()
      };
      return { ...prev, loans: [...prev.loans, newLoan] };
    });
    addAuditLog('REQUEST_LOAN', `Loan requested`);
  }, [addAuditLog]);
  const updateLoan = useCallback((id: string, data: any) => {
    setState(prev => ({ ...prev, loans: prev.loans.map(l => l.id === id ? { ...l, ...data } : l) }));
  }, []);
  const approveLoan = useCallback((id: string, monthlyInstallment: number) => {
    setState(prev => ({ ...prev, loans: prev.loans.map(l => l.id === id ? { ...l, status: LoanStatus.APPROVED, monthlyInstallment } : l) }));
    addAuditLog('APPROVE_LOAN', `Loan ${id} approved`);
  }, [addAuditLog]);
  const rejectLoan = useCallback((id: string) => {
     setState(prev => ({ ...prev, loans: prev.loans.map(l => l.id === id ? { ...l, status: LoanStatus.REJECTED } : l) }));
  }, []);
  const cancelLoan = useCallback((id: string) => {
    setState(prev => ({ ...prev, loans: prev.loans.map(l => l.id === id ? { ...l, status: LoanStatus.CANCELLED } : l) }));
  }, []);

  // --- Payroll ---
  const calculatePayrollDraft = useCallback((month: string): PayslipItem[] => {
    const employees = state.users.filter(u => u.role === Role.EMPLOYEE || u.role === Role.ADMIN || u.role === Role.SUPERVISOR);
    return employees.map(emp => {
      const att = state.attendance.find(a => a.employeeId === emp.id && a.month === month) || {
          id: 'temp', employeeId: emp.id, month, 
          workingDays: 22, presentDays: 22, sickDays: 0, permissionDays: 0, alphaDays: 0, absentDays: 0,
          overtimeHours: 0, lateArrivals: 0, shiftNightCount: 0, fieldTasks: 0
      };
      let loanDed = 0;
      let remaining = 0;
      const userLoans = state.loans.filter(l => l.employeeId === emp.id && l.status === LoanStatus.APPROVED && l.remainingAmount > 0);
      userLoans.forEach(l => {
          const ded = Math.min(l.remainingAmount, l.monthlyInstallment);
          loanDed += ded;
          remaining += (l.remainingAmount - ded); 
      });
      const payslip = calculateEmployeePayslip(emp, att, state.company, loanDed, state.ptkpRates);
      payslip.loanRemainingAfter = remaining;
      return payslip;
    });
  }, [state.users, state.attendance, state.loans, state.company, state.ptkpRates]);

  const closePayroll = useCallback((month: string, slips: PayslipItem[]) => {
    setState(prev => {
        if (prev.payrolls.some(p => p.month === month)) return prev;
        const newLoans = [...prev.loans];
        slips.forEach(s => {
            if (s.loanDeduction > 0) {
                const loansToDeduct = newLoans.filter(l => l.employeeId === s.employeeId && l.status === LoanStatus.APPROVED && l.remainingAmount > 0);
                loansToDeduct.forEach(l => {
                    const ded = Math.min(l.remainingAmount, l.monthlyInstallment);
                    l.remainingAmount -= ded;
                    if (l.remainingAmount <= 0) l.status = LoanStatus.PAID;
                });
            }
        });
        return {
            ...prev,
            payrolls: [...prev.payrolls, { 
                id: `pr-${month}`, month, isClosed: true, slips, 
                closedAt: new Date().toISOString(), closedBy: prev.currentUser?.id,
                totalPayout: slips.reduce((a, s) => a + s.finalSalary, 0),
                totalTax: slips.reduce((a, s) => a + s.taxPPh21, 0)
            }],
            loans: newLoans
        };
    });
    addAuditLog('CLOSE_PAYROLL', `Payroll closed for ${month}`);
  }, [addAuditLog]);

  const savePayrollAnalysis = useCallback((month: string, analysis: string) => {
    setState(prev => ({ ...prev, payrolls: prev.payrolls.map(p => p.month === month ? { ...p, aiAnalysis: analysis } : p) }));
  }, []);

  const markNotificationAsRead = useCallback((id: string) => {
    setState(prev => ({ ...prev, notifications: prev.notifications.map(n => n.id === id ? { ...n, isRead: true } : n) }));
  }, []);
  const markAllNotificationsAsRead = useCallback(() => {
    setState(prev => ({ ...prev, notifications: prev.notifications.map(n => n.userId === prev.currentUser?.id ? { ...n, isRead: true } : n) }));
  }, []);

  return {
    ...state, isReady,
    login, logout, addAuditLog,
    updateCompanySettings, updatePTKPRates, backupData, restoreData,
    addAllowanceTemplate, deleteAllowanceTemplate,
    updateUserRole, updateUserDetails, addSalaryHistory,
    updateAttendance, bulkUpdateAttendance, importAttendance,
    addLoanType, deleteLoanType, bulkDeleteLoanTypes, bulkToggleLoanTypeStatus,
    requestLoan, updateLoan, cancelLoan, approveLoan, rejectLoan,
    calculatePayrollDraft, closePayroll, savePayrollAnalysis,
    markNotificationAsRead, markAllNotificationsAsRead
  };
};
