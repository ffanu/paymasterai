
import React, { useState, useEffect } from 'react';
import { useStore } from '../../services/store';
import { Role, PayslipItem, PayrollRun } from '../../types';
import { analyzePayroll, comparePayrolls } from '../../services/geminiService';

const PayrollPage = () => {
  const { currentUser, payrolls, calculatePayrollDraft, closePayroll, company, attendance, savePayrollAnalysis } = useStore();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [draft, setDraft] = useState<PayslipItem[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedLoanSlip, setSelectedLoanSlip] = useState<PayslipItem | null>(null);
  
  if (!currentUser) return null;
  const isAdmin = currentUser.role === Role.ADMIN || currentUser.role === Role.SUPERADMIN;
  const closedPayroll = payrolls.find(p => p.month === month);

  useEffect(() => {
    if (closedPayroll) {
        setDraft(closedPayroll.slips);
    } else {
        setDraft(calculatePayrollDraft(month));
    }
  }, [month, calculatePayrollDraft, closedPayroll, attendance]);

  const handleClose = () => {
      if(confirm(`Finalisasi Payroll ${month}?`)) closePayroll(month, draft);
  };

  const handleAnalyze = async () => {
    if (!closedPayroll) return;
    setIsAnalyzing(true);
    
    try {
        // 1. Analisis Anomali & Ringkasan (Current Month)
        const analysisResult = await analyzePayroll(closedPayroll);
        let finalResult = `## 📝 Ringkasan & Anomali\n${analysisResult}`;

        // 2. Analisis Komparatif (vs Previous Month)
        // Calculate previous month string YYYY-MM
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

  // Helper for currency
  const fmt = (n: number) => n.toLocaleString('id-ID');
  
  const generatePDF = (slip: PayslipItem) => {
      const doc = new window.jspdf.jsPDF();
      
      // Header
      doc.setFillColor(30, 41, 59); // Slate 900
      doc.rect(0, 0, 210, 40, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(22);
      doc.text("SLIP GAJI", 105, 20, { align: 'center' });
      doc.setFontSize(10);
      doc.text(`Periode: ${month}`, 105, 30, { align: 'center' });
  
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
      
      // Add QR Code placeholder if library loaded
      if (window.QRCode) {
           // Since we can't easily render to DOM and grab img in this flow without a hidden div, 
           // we skip visual QR for now or implement a canvas solution.
           // doc.text("[QR Code Validasi]", 180, 30); 
      }
  
      doc.save(`SlipGaji_${slip.employeeName}_${month}.pdf`);
  };

  return (
    <div className="space-y-6 animate-in pb-10">
      <header className="flex justify-between items-center">
        <div>
            <h1 className="text-2xl font-bold text-slate-800">Penggajian Terpadu</h1>
            <p className="text-slate-500">Breakdown komponen gaji lengkap</p>
        </div>
        <div className="flex gap-3 items-center">
            <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-600">Periode:</span>
                <input type="month" value={month} onChange={e => setMonth(e.target.value)} className="border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 bg-white shadow-sm"/>
            </div>
            {!closedPayroll && isAdmin && (
                <button onClick={handleClose} className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700 shadow-lg transition-transform hover:scale-105 flex items-center gap-2">
                    <i className="fa-solid fa-lock"></i> Finalisasi & Tutup
                </button>
            )}
            {closedPayroll && isAdmin && !closedPayroll.aiAnalysis && (
                <button 
                    onClick={handleAnalyze} 
                    disabled={isAnalyzing}
                    className="bg-purple-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-purple-700 shadow-lg transition-transform hover:scale-105 flex items-center gap-2 disabled:opacity-50"
                >
                    {isAnalyzing ? <i className="fa-solid fa-circle-notch fa-spin"></i> : <i className="fa-solid fa-wand-magic-sparkles"></i>}
                    Analisis AI
                </button>
            )}
        </div>
      </header>

      {/* AI Analysis Result Section */}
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
              {isAdmin && (
                  <button 
                    onClick={handleAnalyze} 
                    disabled={isAnalyzing}
                    className="text-xs font-bold text-purple-600 hover:bg-purple-50 px-3 py-1.5 rounded border border-purple-200 transition-colors"
                  >
                    {isAnalyzing ? 'Menganalisis...' : 'Regenerate'}
                  </button>
              )}
           </div>
           <div className="p-6 bg-slate-50/50">
              <div className="prose prose-sm max-w-none text-slate-700">
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed bg-white p-4 rounded-lg border border-slate-200 shadow-sm">{closedPayroll.aiAnalysis}</pre>
              </div>
           </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-xs text-left whitespace-nowrap">
          <thead className="bg-slate-50 text-slate-500 border-b uppercase font-bold">
            <tr>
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
              {closedPayroll && <th className="px-3 py-3 text-center">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {draft.length === 0 ? (
                <tr><td colSpan={12} className="p-8 text-center text-slate-400 italic">Belum ada data penggajian untuk periode ini.</td></tr>
            ) : (
                draft.map((slip, i) => (
                <tr key={i} className="hover:bg-slate-50">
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
                    {closedPayroll && (
                        <td className="px-3 py-3 text-center">
                            <div className="flex justify-center gap-2">
                                <button 
                                    onClick={() => generatePDF(slip)}
                                    className="text-blue-600 hover:bg-blue-50 p-1.5 rounded transition-colors" 
                                    title="Download Slip PDF"
                                >
                                    <i className="fa-solid fa-file-pdf"></i>
                                </button>
                                {slip.loanDeduction > 0 && (
                                    <button 
                                        onClick={() => setSelectedLoanSlip(slip)}
                                        className="text-amber-600 hover:bg-amber-50 p-1.5 rounded transition-colors" 
                                        title="Detail Potongan Pinjaman"
                                    >
                                        <i className="fa-solid fa-receipt"></i>
                                    </button>
                                )}
                            </div>
                        </td>
                    )}
                </tr>
                ))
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
    </div>
  );
};

export default PayrollPage;
