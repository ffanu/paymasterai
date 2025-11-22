
import { CompanySettings, PTKPStatus, User, AttendanceRecord, SalaryComponent, PayslipItem } from "../types";

// --- PPh 21 Logic ---
export const calculatePPh21 = (
  grossMonthly: number, 
  ptkpStatus: PTKPStatus, 
  ptkpRates: Record<string, number>,
  hasNPWP: boolean = true
): number => {
  // 1. Annualize
  const grossAnnual = grossMonthly * 12;

  // 2. Biaya Jabatan (5% max 6jt/year)
  const biayaJabatan = Math.min(grossAnnual * 0.05, 6000000);

  // 3. Net Annual
  const netAnnual = grossAnnual - biayaJabatan;

  // 4. PTKP (Get from state config)
  const ptkp = (ptkpRates && ptkpRates[ptkpStatus]) || 54000000;

  // 5. PKP (Penghasilan Kena Pajak)
  let pkp = netAnnual - ptkp;
  if (pkp <= 0) return 0;
  
  // Round down to thousands
  pkp = Math.floor(pkp / 1000) * 1000;

  // 6. Progressive Rates (UU HPP 2024)
  let taxAnnual = 0;
  
  if (pkp > 0) {
      const layer = Math.min(pkp, 60000000);
      taxAnnual += layer * 0.05;
      pkp -= layer;
  }
  if (pkp > 0) {
      const layer = Math.min(pkp, 190000000); // 250 - 60
      taxAnnual += layer * 0.15;
      pkp -= layer;
  }
  if (pkp > 0) {
      const layer = Math.min(pkp, 250000000); // 500 - 250
      taxAnnual += layer * 0.25;
      pkp -= layer;
  }
  if (pkp > 0) {
      const layer = Math.min(pkp, 4500000000); // 5M - 500jt
      taxAnnual += layer * 0.30;
      pkp -= layer;
  }
  if (pkp > 0) {
      taxAnnual += pkp * 0.35;
  }

  // Penalty for no NPWP (+20%)
  if (!hasNPWP) {
      taxAnnual = taxAnnual * 1.2;
  }

  // Return Monthly Tax
  return taxAnnual / 12;
};

// --- Overtime Calculation (Depnaker Modified) ---
export const calculateOvertime = (
  baseSalary: number, 
  fixedAllowances: number, 
  hours: number,
  company: CompanySettings
): number => {
  const rate = company?.overtimeRate || 173;
  const hourlyRate = (baseSalary + fixedAllowances) / rate;
  
  if (hours <= 0) return 0;

  const mult = company?.overtimeMultiplierFirst || 1.5;
  return Math.round(hours * mult * hourlyRate);
};

// --- Full Payroll Calculator ---
export const calculateEmployeePayslip = (
  user: User, 
  attendance: AttendanceRecord, 
  company: CompanySettings, 
  loanDeduction: number,
  ptkpRates: Record<string, number>
): PayslipItem => {
  
  // 1. Components - Safe reduce with optional chaining
  const fixedAllowanceTotal = user.fixedAllowances ? user.fixedAllowances.reduce((sum, c) => sum + c.amount, 0) : 0;
  
  // 2. Incentives
  const shiftIncentive = (attendance.shiftNightCount || 0) * (company.nightShiftIncentive || 0);
  const fieldIncentive = (attendance.fieldTasks || 0) * (company.fieldTaskIncentive || 0);
  
  // 3. Overtime
  const overtimePay = calculateOvertime(user.baseSalary, fixedAllowanceTotal, attendance.overtimeHours || 0, company);
  
  // 4. Gross Income
  const grossIncome = user.baseSalary + fixedAllowanceTotal + overtimePay + shiftIncentive + fieldIncentive;

  // 5. Deductions
  // Absence Deduction: (Base / WorkingDays) * (Alpha + Permission). 
  // Note: Sick days (Sakit with letter) are typically paid in ID payroll, so we don't deduct.
  // Alpha (Absent without notice) and Permission (Izin - typically unpaid or deducted) are deducted.
  const workingDays = attendance.workingDays || 22;
  const dailySalary = user.baseSalary / workingDays;
  
  const alphaDays = attendance.alphaDays || 0;
  const permissionDays = attendance.permissionDays || 0;
  const sickDays = attendance.sickDays || 0;
  
  // Total deductible days = Alpha + Permission
  const deductibleDays = alphaDays + permissionDays;
  const absenceDeduction = deductibleDays * dailySalary;
  
  // BPJS (Employee Share)
  const bpjsDeduction = grossIncome * ((company.bpjsRate || 3) / 100);

  // Tax PPh21
  const tax = calculatePPh21(grossIncome, user.ptkpStatus, ptkpRates, !!user.npwp);

  // 6. Final Net
  const totalDeduction = absenceDeduction + loanDeduction + bpjsDeduction + tax;
  const netSalary = grossIncome - totalDeduction;

  return {
      employeeId: user.id,
      employeeName: user.name,
      division: user.division,
      ptkp: user.ptkpStatus,
      baseSalary: user.baseSalary,
      fixedAllowancesAmount: fixedAllowanceTotal,
      overtimeAmount: overtimePay,
      shiftIncentive: shiftIncentive,
      fieldIncentive: fieldIncentive,
      bonusAmount: 0,
      grossIncome: grossIncome,
      taxPPh21: tax,
      absenceDeduction: absenceDeduction,
      loanDeduction: loanDeduction,
      bpjsDeduction: bpjsDeduction,
      finalSalary: Math.max(0, netSalary),
      loanRemainingAfter: 0,
      workingDays: workingDays,
      absentDays: alphaDays + permissionDays + sickDays, // For report: sum of all non-working
      attendanceDetail: `H:${attendance.presentDays} S:${sickDays} I:${permissionDays} A:${alphaDays}`
  };
};
