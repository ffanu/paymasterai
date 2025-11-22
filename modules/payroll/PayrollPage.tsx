
import React, { useState, useEffect, useMemo } from 'react';
import { useStore } from '../../services/store';
import { Role, PayslipItem, PayrollRun } from '../../types';
import { analyzePayroll, comparePayrolls } from '../../services/geminiService';
import Toast from '../../components/Toast';

const PayrollPage = () => {
  const { currentUser, payrolls, calculatePayrollDraft, closePayroll, company, attendance, savePayrollAnalysis, users } = useStore();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [draft, setDraft] = useState<PayslipItem[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isTransferring, setIsTransferring] = useState(false);
  const [selectedLoanSlip, setSelectedLoanSlip] = useState<PayslipItem | null>(null);
  const [expandedSlipId, setExpandedSlipId] = useState<string | null>(null);
  const [toast, setToast] = useState<{msg: string, type: 'success'|'error'|'info'} | null>(null);
  
  // Confirm Modal State
  const [confirmModal, setConfirmModal] = useState<{isOpen: boolean, title: string, msg: string, action: () => void}>({
      isOpen: false, title: '', msg: '', action: () => {}
  });

  if (!currentUser) return null;
  const isAdmin = currentUser.role === Role.ADMIN || currentUser.role === Role.SUPERADMIN;
  
  // --- ADMIN LOGIC ---
  const closedPayroll = payrolls.find(p => p.month === month);

  useEffect(() => {
    if (isAdmin) {
        if (closedPayroll) {
            setDraft(closedPayroll.slips);
        } else {
            setDraft(calculatePayrollDraft(month));
        }
    }
  }, [month, calculatePayrollDraft, closedPayroll, attendance, isAdmin]);

  const initiateClose = () => {
      setConfirmModal({
          isOpen: true,
          title: 'Finalisasi Payroll',
          msg: `Apakah Anda yakin ingin menutup payroll untuk periode ${month}? Tindakan ini akan mengunci data absensi dan pinjaman.`,
          action: () => {
              closePayroll(month, draft);
              setConfirmModal(prev => ({ ...prev, isOpen: false }));
          }
      });
  };

  const handleRefreshPreview = () => {
      setDraft(calculatePayrollDraft(month));
      setToast({ msg: "Data preview payroll telah diperbarui.", type: 'info' });
  };

  const handleDownloadCSV = () => {
      const headers = ['Employee ID', 'Name', 'Division', 'Base Salary', 'Allowances', 'Overtime', 'Gross', 'Deductions', 'Net Pay'];
      const rows = draft.map(s => [
          s.employeeId,
          s.employeeName,
          s.division,
          s.baseSalary,
          s.fixedAllowancesAmount,
          s.overtimeAmount,
          s.grossIncome,
          (s.absenceDeduction + s.bpjsDeduction + s.taxPPh21 + s.loanDeduction),
          s.finalSalary
      ]);
      
      const csvContent = [
          headers.join(','),
          ...rows.map(r => r.join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `payroll_report_${month}.csv`;
      link.click();
  };

  const handleBCATransfer = () => {
      if (!company.bcaSettings?.isEnabled) {
          setToast({ msg: "Integrasi BCA belum diaktifkan di Pengaturan.", type: 'error' });
          return;
      }
      if (!company.bcaSettings?.apiKey) {
          setToast({ msg: "API Key BCA belum dikonfigurasi.", type: 'error' });
          return;
      }

      setIsTransferring(true);
      
      // Simulate API Delay and Processing
      setTimeout(() => {
          const totalEmployees = draft.length;
          const validAccounts = draft.filter(slip => {
              const user = users.find(u => u.id === slip.employeeId);
              return user && user.bankName && user.bankAccount;
          }).length;

          setIsTransferring(false);
          
          if (validAccounts === 0) {
              setToast({ msg: "Gagal: Tidak ada karyawan dengan data rekening bank yang valid.", type: 'error' });
          } else {
              setToast({ 
                  msg: `Transfer Berhasil Diproses! Terkirim ke ${validAccounts} dari ${totalEmployees} karyawan via BCA Corporate ID: ${company.bcaSettings.corporateId}`, 
                  type: 'success' 
              });
          }
      }, 2000);
  };

  const handleAnalyze = async () => {
    if (!closedPayroll) return;
    setIsAnalyzing(true);
    
    try {
        const analysisResult = await analyzePayroll(closedPayroll);
        let finalResult = `## 📝 Ringkasan & Anomali\n${analysisResult}`;

        const currDate = new Date(month + '-01');
        currDate.setMonth(currDate.getMonth() - 1);
        const prevYear = currDate.getFullYear();
        const prevMonthVal = String(currDate.getMonth() + 1).padStart(2, '0');
        const prevMonthStr = `${prevYear}-${prevMonthVal}`;

        const prevPayroll = payrolls.find(p => p.month === prevMonthStr && p.isClosed);

        if (prevPayroll) {
            const comparisonResult = await comparePayrolls(closedPayroll, prevPayroll);
            finalResult += `\n\n---\n\n## 📊 Analisis Komparatif (vs ${prevMonthStr})\n${comparisonResult}`;
        } else {
            finalResult += `\n\n---\n\n*Tidak ada data payroll bulan sebelumnya (${prevMonthStr}) untuk perbandingan.*`;
        }

        savePayrollAnalysis(month, finalResult);
    } catch (error) {
        console.error("AI Error", error);
        alert("Gagal melakukan analisis AI.");
    } finally {
        setIsAnalyzing(false);
    }
  };

  // --- EMPLOYEE LOGIC ---
  const myHistory = useMemo(() => {
      if (isAdmin) return [];
      return payrolls
        .filter(p => p.isClosed)
        .map(p => {
            const slip = p.slips.find(s => s.employeeId === currentUser.id);
            return slip ? { ...slip, month: p.month } : null;
        })
        .filter((s): s is (PayslipItem & { month: string }) => s !== null)
        .sort((a, b) => b.month.localeCompare(a.month));
  }, [payrolls, currentUser.id, isAdmin]);

  // Helper for currency
  const fmt = (n: number) => n.toLocaleString('id-ID');
  
  const generatePDF = (slip: PayslipItem, slipMonth: string = month) => {
      const doc = new window.jspdf.jsPDF();
      
      // Header
      doc.setFillColor(30, 41, 59); // Slate 900
      doc.rect(0, 0, 210, 40, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(22);
      doc.text("SLIP GAJI", 105, 20, { align: 'center' });
      doc.setFontSize(10);
      doc.text(`Periode: ${slipMonth}`, 105, 30, { align: 'center' });
  
      // Details
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(12);
      let y = 50;
      
      doc.text(`Nama: ${slip.employeeName}`, 20, y);
      doc.text(`ID: ${slip.employeeId}`, 150, y);
      y += 7;
      doc.text(`Jabatan: ${slip.division}`, 20, y);
      y += 10;
      
      // Table
      const tableData = [
        ['PENDAPATAN', 'JUMLAH (Rp)'],
        ['Gaji Pokok', fmt(slip.baseSalary)],
        ['Tunjangan Tetap', fmt(slip.fixedAllowancesAmount)],
        ['Lembur', fmt(slip.overtimeAmount)],
        ['Insentif', fmt(slip.shiftIncentive + slip.fieldIncentive)],
        ['', ''],
        ['POTONGAN', 'JUMLAH (Rp)'],
        [`Absen/Alfa (${slip.absentDays} hari)`, `-${fmt(slip.absenceDeduction)}`],
        ['BPJS (Karyawan)', `-${fmt(slip.bpjsDeduction)}`],
        ['PPh 21', `-${fmt(slip.taxPPh21)}`],
        ['Pinjaman', `-${fmt(slip.loanDeduction)}`],
        ['', ''],
        ['TOTAL DITERIMA', fmt(slip.finalSalary)]
      ];
  
      doc.autoTable({
        startY: y,
        head: [['Keterangan', 'Nominal']],
        body: tableData,
        theme: 'grid',
        headStyles: { fillColor: [59, 130, 246] },
        columnStyles: { 1: { halign: 'right' } }
      });
      
      const finalY = (doc as any).lastAutoTable.finalY + 10;
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text("Digenerate oleh PayMaster AI System", 105, finalY + 20, { align: 'center' });
  
      doc.save(`SlipGaji_${slip.employeeName}_${slipMonth}.pdf`);
  };

  const PayslipBreakdown = ({ slip }: { slip: PayslipItem }) => (
      <div className="bg-slate-50 p-4 border-t border-slate-200 text-sm grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in">
          <div>
              <h4 className="font-bold text-slate-700 mb-2 uppercase text-xs border-b pb-1">Pendapatan</h4>
              <div className="space-y-1">
                  <div className="flex justify-between text-slate-600"><span>Gaji Pokok</span><span>Rp {fmt(slip.baseSalary)}</span></div>
                  <div className="flex justify-between text-slate-600"><span>Tunjangan Tetap</span><span>Rp {fmt(slip.fixedAllowancesAmount)}</span></div>
                  <div className="flex justify-between text-blue-600"><span>Lembur</span><span>Rp {fmt(slip.overtimeAmount)}</span></div>
                  <div className="flex justify-between text-blue-600"><span>Insentif Shift</span><span>Rp {fmt(slip.shiftIncentive)}</span></div>
                  <div className="flex justify-between text-blue-600"><span>Insentif Lapangan</span><span>Rp {fmt(slip.fieldIncentive)}</span></div>
                  <div className="flex justify-between font-bold text-slate-800 pt-1 border-t border-slate-200 mt-1"><span>Gross Income</span><span>Rp {fmt(slip.grossIncome)}</span></div>
              </div>
          </div>
          <div>
              <h4 className="font-bold text-slate-700 mb-2 uppercase text-xs border-b pb-1">Potongan</h4>
              <div className="space-y-1">
                  <div className="flex justify-between text-red-500"><span>Absen/Alfa ({slip.absentDays} hari)</span><span>-Rp {fmt(slip.absenceDeduction)}</span></div>
                  <div className="flex justify-between text-red-500"><span>BPJS Ketenagakerjaan</span><span>-Rp {fmt(slip.bpjsDeduction)}</span></div>
                  <div className="flex justify-between text-red-500"><span>Pajak PPh 21</span><span>-Rp {fmt(slip.taxPPh21)}</span></div>
                  <div className="flex justify-between text-amber-600"><span>Pinjaman Karyawan</span><span>-Rp {fmt(slip.loanDeduction)}</span></div>
              </div>
          </div>
          <div className="flex flex-col justify-center items-center bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
              <span className="text-xs font-bold text-slate-400 uppercase mb-1">Take Home Pay</span>
              <span className="text-2xl font-bold text-emerald-600">Rp {fmt(slip.finalSalary)}</span>
              <span className="text-[10px] text-slate-400 mt-2">Ditransfer ke Rekening Terdaftar</span>
          </div>
      </div>
  );

  // ====================
  // EMPLOYEE VIEW RENDER
  // ====================
  if (!isAdmin) {
      return (
        <div className="space-y-6 animate-in pb-10">
            <header>
                <h1 className="text-2xl font-bold text-slate-800">History Gajian Bulanan</h1>
                <p className="text-slate-500">Arsip lengkap slip gaji dan pendapatan Anda</p>
            </header>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-bold text-slate-500">
                        <tr>
                            <th className="px-6 py-4">Periode</th>
                            <th className="px-6 py-4 text-right">Gaji Pokok</th>
                            <th className="px-6 py-4 text-right">Tunjangan + Lembur</th>
                            <th className="px-6 py-4 text-right text-red-500">Total Potongan</th>
                            <th className="px-6 py-4 text-right font-bold text-slate-800">Gaji Bersih</th>
                            <th className="px-6 py-4 text-center">Download</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {myHistory.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-6 py-12 text-center text-slate-400 italic">
                                    <div className="mb-2 text-3xl opacity-30"><i className="fa-solid fa-folder-open"></i></div>
                                    Belum ada riwayat penggajian.
                                </td>
                            </tr>
                        ) : (
                            myHistory.map((slip) => {
                                const totalAllowances = slip.fixedAllowancesAmount + slip.overtimeAmount + slip.shiftIncentive + slip.fieldIncentive;
                                const totalDeductions = slip.absenceDeduction + slip.bpjsDeduction + slip.taxPPh21 + slip.loanDeduction;
                                
                                return (
                                    <tr key={slip.month} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="font-bold text-slate-800">
                                                {new Date(slip.month + '-01').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
                                            </div>
                                            <div className="text-xs text-slate-400">{slip.month}</div>
                                        </td>
                                        <td className="px-6 py-4 text-right text-slate-600">Rp {fmt(slip.baseSalary)}</td>
                                        <td className="px-6 py-4 text-right text-blue-600 font-medium">+Rp {fmt(totalAllowances)}</td>
                                        <td className="px-6 py-4 text-right text-red-500">-Rp {fmt(totalDeductions)}</td>
                                        <td className="px-6 py-4 text-right">
                                            <span className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-lg font-bold border border-emerald-100 font-mono">
                                                Rp {fmt(slip.finalSalary)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <button 
                                                onClick={() => generatePDF(slip, slip.month)}
                                                className="text-slate-500 hover:text-blue-600 hover:bg-blue-50 p-2 rounded-full transition-all"
                                                title="Download Slip Gaji"
                                            >
                                                <i className="fa-solid fa-file-arrow-down text-lg"></i>
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
      );
  }

  // =================
  // ADMIN VIEW RENDER
  // =================
  return (
    <div className="space-y-6 animate-in pb-10">
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      
      {/* Enhanced Header */}
      <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
        <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold text-slate-800">Penggajian Terpadu</h1>
            
            {/* Status Badge */}
            <div className="flex items-center gap-3">
                {closedPayroll ? (
                    <span className="bg-emerald-100 text-emerald-700 text-xs px-3 py-1 rounded-full font-bold border border-emerald-200 uppercase tracking-wide flex items-center gap-2">
                        <i className="fa-solid fa-check-circle"></i> CLOSED (Final)
                    </span>
                ) : (
                    <span className="bg-blue-100 text-blue-700 text-xs px-3 py-1 rounded-full font-bold border border-blue-200 uppercase tracking-wide flex items-center gap-2 animate-pulse">
                        <i className="fa-solid fa-pen-ruler"></i> DRAFT / PREVIEW
                    </span>
                )}
                <span className="text-sm text-slate-500">
                    {new Date(month + '-01').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
                </span>
            </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
            <div className="border-r border-slate-200 pr-3">
                <input type="month" value={month} onChange={e => setMonth(e.target.value)} className="border-none outline-none text-sm font-bold text-slate-700 bg-transparent"/>
            </div>
            
            {/* ACTIONS TOOLBAR */}
            {!closedPayroll && (
                <>
                    <button 
                        onClick={handleRefreshPreview} 
                        className="px-4 py-2 text-slate-600 hover:bg-slate-50 hover:text-blue-600 rounded-lg text-xs font-bold transition-colors border border-transparent hover:border-slate-200 flex items-center gap-2"
                        title="Recalculate Draft"
                    >
                        <i className="fa-solid fa-rotate-right"></i> Preview Payroll
                    </button>
                    <div className="h-6 w-px bg-slate-200"></div>
                    <button 
                        onClick={initiateClose} 
                        className="bg-blue-600 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-blue-700 shadow-md transition-all flex items-center gap-2"
                    >
                        <i className="fa-solid fa-file-signature"></i> Finalize & Close Payroll
                    </button>
                </>
            )}
            
            {closedPayroll && (
                <>
                    <button 
                        onClick={handleDownloadCSV}
                        className="px-4 py-2 text-slate-600 hover:bg-slate-50 hover:text-blue-600 rounded-lg text-xs font-bold transition-colors border border-transparent hover:border-slate-200 flex items-center gap-2"
                    >
                        <i className="fa-solid fa-file-csv"></i> Download Report
                    </button>
                    
                    {company.bcaSettings?.isEnabled && (
                        <button 
                            onClick={handleBCATransfer} 
                            disabled={isTransferring}
                            className="px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg text-xs font-bold transition-colors border border-blue-100 hover:border-blue-200 flex items-center gap-2"
                        >
                            {isTransferring ? <i className="fa-solid fa-circle-notch fa-spin"></i> : <i className="fa-solid fa-money-bill-transfer"></i>}
                            Transfer Gaji (BCA)
                        </button>
                    )}

                    <div className="h-6 w-px bg-slate-200"></div>

                    {!closedPayroll.aiAnalysis ? (
                        <button 
                            onClick={handleAnalyze} 
                            disabled={isAnalyzing}
                            className="bg-purple-600 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-purple-700 shadow-md transition-all flex items-center gap-2"
                        >
                            {isAnalyzing ? <i className="fa-solid fa-circle-notch fa-spin"></i> : <i className="fa-solid fa-wand-magic-sparkles"></i>}
                            Generate AI Summary
                        </button>
                    ) : (
                        <span className="text-xs font-bold text-purple-600 px-2 flex items-center gap-1">
                            <i className="fa-solid fa-check-double"></i> AI Ready
                        </span>
                    )}
                </>
            )}
        </div>
      </header>

      {/* AI Analysis Result Section (Admin Only) */}
      {closedPayroll?.aiAnalysis && (
        <div className="bg-white rounded-xl border border-purple-200 p-0 shadow-sm overflow-hidden animate-in fade-in slide-in-from-top-4">
           <div className="bg-gradient-to-r from-purple-50 to-white p-4 border-b border-purple-100 flex justify-between items-center">
              <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center text-purple-600 shadow-sm">
                      <i className="fa-solid fa-robot text-lg"></i>
                  </div>
                  <div>
                      <h3 className="font-bold text-purple-900">Wawasan & Analisis Gaji AI</h3>
                      <p className="text-xs text-purple-500">Didukung oleh Gemini 2.5 Flash • {new Date().toLocaleDateString('id-ID')}</p>
                  </div>
              </div>
              <button 
                onClick={handleAnalyze} 
                disabled={isAnalyzing}
                className="text-xs font-bold text-purple-600 hover:bg-purple-50 px-3 py-1.5 rounded border border-purple-200 transition-colors"
              >
                {isAnalyzing ? 'Menganalisis...' : 'Regenerate Analysis'}
              </button>
           </div>
           <div className="p-6 bg-slate-50/50">
              <div className="prose prose-sm max-w-none text-slate-700">
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed bg-white p-4 rounded-lg border border-slate-200 shadow-sm">{closedPayroll.aiAnalysis}</pre>
              </div>
           </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-xs text-left whitespace-nowrap">
          <thead className="bg-slate-50 text-slate-500 border-b uppercase font-bold">
            <tr>
              <th className="w-8 px-2"></th>
              <th className="px-3 py-3 sticky left-0 bg-slate-50 z-10">Karyawan</th>
              <th className="px-3 py-3 text-right">Gaji Pokok</th>
              <th className="px-3 py-3 text-right">Tunjangan</th>
              <th className="px-3 py-3 text-right text-blue-600">Lembur</th>
              <th className="px-3 py-3 text-right text-blue-600">Insentif</th>
              <th className="px-3 py-3 text-right bg-slate-100 font-bold">Gross</th>
              <th className="px-3 py-3 text-right text-red-500">Absen/Alfa</th>
              <th className="px-3 py-3 text-right text-red-500">BPJS</th>
              <th className="px-3 py-3 text-right text-red-500">PPh 21</th>
              <th className="px-3 py-3 text-right text-red-500">Pinjaman</th>
              <th className="px-3 py-3 text-right bg-emerald-50 font-bold text-emerald-700 text-sm">Net Pay</th>
              <th className="px-3 py-3 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {draft.length === 0 ? (
                <tr><td colSpan={13} className="p-8 text-center text-slate-400 italic">Belum ada data penggajian untuk periode ini.</td></tr>
            ) : (
                draft.map((slip, i) => {
                    const isExpanded = expandedSlipId === slip.employeeId;
                    return (
                    <React.Fragment key={i}>
                        <tr className={`hover:bg-slate-50 transition-colors ${isExpanded ? 'bg-blue-50/30' : ''}`}>
                            <td className="px-2 text-center">
                                <button 
                                    onClick={() => setExpandedSlipId(isExpanded ? null : slip.employeeId)}
                                    className={`text-slate-400 hover:text-blue-600 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                                >
                                    <i className="fa-solid fa-chevron-right"></i>
                                </button>
                            </td>
                            <td className="px-3 py-3 sticky left-0 bg-white border-r z-10">
                                <div className="font-bold text-slate-700">{slip.employeeName}</div>
                                <div className="text-[10px] text-slate-400">{slip.division} • {slip.ptkp}</div>
                            </td>
                            <td className="px-3 py-3 text-right">{fmt(slip.baseSalary)}</td>
                            <td className="px-3 py-3 text-right">{fmt(slip.fixedAllowancesAmount)}</td>
                            <td className="px-3 py-3 text-right text-blue-600 font-medium">{fmt(slip.overtimeAmount)}</td>
                            <td className="px-3 py-3 text-right text-blue-600">{fmt(slip.shiftIncentive + slip.fieldIncentive)}</td>
                            <td className="px-3 py-3 text-right bg-slate-50 font-bold border-l border-r">{fmt(slip.grossIncome)}</td>
                            <td className="px-3 py-3 text-right text-red-500">{fmt(slip.absenceDeduction)}</td>
                            <td className="px-3 py-3 text-right text-red-500">{fmt(slip.bpjsDeduction)}</td>
                            <td className="px-3 py-3 text-right text-red-500">{fmt(slip.taxPPh21)}</td>
                            <td className="px-3 py-3 text-right text-red-500">{fmt(slip.loanDeduction)}</td>
                            <td className="px-3 py-3 text-right bg-emerald-50 font-bold text-emerald-700 border-l">{fmt(slip.finalSalary)}</td>
                            <td className="px-3 py-3 text-center">
                                <div className="flex justify-center gap-2">
                                    {closedPayroll ? (
                                        <>
                                            <button 
                                                onClick={() => generatePDF(slip)}
                                                className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 p-1.5 rounded transition-colors" 
                                                title="Download Slip PDF"
                                            >
                                                <i className="fa-solid fa-file-pdf"></i>
                                            </button>
                                            {slip.loanDeduction > 0 && (
                                                <button 
                                                    onClick={() => setSelectedLoanSlip(slip)}
                                                    className="text-amber-600 hover:text-amber-800 hover:bg-amber-50 p-1.5 rounded transition-colors" 
                                                    title="Detail Potongan Pinjaman"
                                                >
                                                    <i className="fa-solid fa-receipt"></i>
                                                </button>
                                            )}
                                        </>
                                    ) : (
                                        <span className="text-[10px] text-slate-400 font-medium bg-slate-100 px-2 py-1 rounded">Preview</span>
                                    )}
                                </div>
                            </td>
                        </tr>
                        {isExpanded && (
                            <tr>
                                <td colSpan={13} className="p-0">
                                    <PayslipBreakdown slip={slip} />
                                </td>
                            </tr>
                        )}
                    </React.Fragment>
                    );
                })
            )}
          </tbody>
        </table>
      </div>

      {/* Loan Details Modal */}
      {selectedLoanSlip && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 rounded-xl w-full max-w-sm shadow-2xl border border-slate-200 animate-in zoom-in-95">
            <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-800 text-lg">Detail Pinjaman</h3>
                <button onClick={() => setSelectedLoanSlip(null)} className="text-slate-400 hover:text-slate-600">
                    <i className="fa-solid fa-xmark text-xl"></i>
                </button>
            </div>
            <div className="space-y-4">
                <div>
                    <p className="text-xs text-slate-500 uppercase font-bold">Karyawan</p>
                    <p className="font-medium text-slate-800">{selectedLoanSlip.employeeName}</p>
                </div>
                 <div>
                    <p className="text-xs text-slate-500 uppercase font-bold">Periode Gaji</p>
                    <p className="font-medium text-slate-800">{month}</p>
                </div>
                <div className="bg-amber-50 p-4 rounded-lg border border-amber-100 space-y-3">
                    <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-600">Potongan Bulan Ini</span>
                        <span className="font-bold text-red-600">-Rp {fmt(selectedLoanSlip.loanDeduction)}</span>
                    </div>
                     <div className="h-px bg-amber-200/50"></div>
                    <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-600">Sisa Hutang (Snapshot)</span>
                        <span className="font-bold text-slate-800">Rp {fmt(selectedLoanSlip.loanRemainingAfter)}</span>
                    </div>
                     <p className="text-[10px] text-amber-700 mt-2 italic flex gap-2">
                        <i className="fa-solid fa-clock-rotate-left mt-0.5"></i>
                        <span>Data tersimpan saat payroll ditutup.</span>
                    </p>
                </div>
            </div>
            <button 
                onClick={() => setSelectedLoanSlip(null)}
                className="w-full mt-6 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium py-2 rounded-lg transition-colors"
            >
                Tutup
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal.isOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white p-6 rounded-xl w-full max-w-sm shadow-2xl animate-in zoom-in-95">
                  <div className="text-center mb-4">
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3 text-blue-600 text-xl">
                          <i className="fa-solid fa-question"></i>
                      </div>
                      <h3 className="font-bold text-slate-800 text-lg">{confirmModal.title}</h3>
                      <p className="text-sm text-slate-500 mt-2">{confirmModal.msg}</p>
                  </div>
                  <div className="flex gap-3">
                      <button 
                          onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                          className="flex-1 py-2 border border-slate-300 rounded-lg text-slate-600 font-medium hover:bg-slate-50 transition-colors"
                      >
                          Batal
                      </button>
                      <button 
                          onClick={confirmModal.action}
                          className="flex-1 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30"
                      >
                          Ya, Lanjutkan
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default PayrollPage;
