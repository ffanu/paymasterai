
import React, { useState, useMemo } from 'react';
import { useStore } from '../../services/store';
import { AttendanceRecord } from '../../types';
import { DEFAULT_WORKING_DAYS } from '../../constants';
import Toast from '../../components/Toast';

const AttendancePage = () => {
  const { users, attendance, updateAttendance, payrolls } = useStore();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [toast, setToast] = useState<{msg: string, type: 'success'|'error'} | null>(null);

  const employees = users.filter(u => u.role !== 'SUPERADMIN'); 
  const isLocked = payrolls.some(p => p.month === month && p.isClosed);

  const getRecord = (empId: string): AttendanceRecord => {
    return attendance.find(a => a.employeeId === empId && a.month === month) || {
      id: '', employeeId: empId, month: month,
      workingDays: DEFAULT_WORKING_DAYS, presentDays: DEFAULT_WORKING_DAYS,
      absentDays: 0, sickDays: 0, permissionDays: 0, alphaDays: 0,
      overtimeHours: 0, lateArrivals: 0, shiftNightCount: 0, fieldTasks: 0
    };
  };

  const handleUpdate = (empId: string, field: keyof AttendanceRecord, value: number) => {
      if(isLocked) return;
      
      // Prevent negative inputs
      const safeValue = Math.max(0, value);
      
      const record = getRecord(empId);
      const updated = { ...record, [field]: safeValue };
      
      // Automatic Recap Logic
      // Present = Working - (Sick + Permission + Alpha)
      // Absent = Sick + Permission + Alpha
      if (['workingDays', 'sickDays', 'permissionDays', 'alphaDays'].includes(field)) {
          const totalAbsent = (updated.sickDays || 0) + (updated.permissionDays || 0) + (updated.alphaDays || 0);
          updated.presentDays = Math.max(0, (updated.workingDays || DEFAULT_WORKING_DAYS) - totalAbsent);
          updated.absentDays = totalAbsent;
      }
      
      updateAttendance(updated);
  };

  // Stats Calculation for Header
  const stats = useMemo(() => {
      let totalSick = 0;
      let totalAlpha = 0;
      let totalPerm = 0;
      let totalOT = 0;
      
      employees.forEach(e => {
          const rec = attendance.find(a => a.employeeId === e.id && a.month === month);
          if (rec) {
              totalSick += rec.sickDays || 0;
              totalAlpha += rec.alphaDays || 0;
              totalPerm += rec.permissionDays || 0;
              totalOT += rec.overtimeHours || 0;
          }
      });
      return { totalSick, totalAlpha, totalPerm, totalOT };
  }, [attendance, month, employees]);

  return (
    <div className="space-y-6 animate-in pb-10">
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}

      <header className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
            <h1 className="text-2xl font-bold text-slate-800">Rekap Absensi & Lembur</h1>
            <p className="text-slate-500">Input detail kehadiran untuk perhitungan gaji otomatis</p>
        </div>
        <input 
            type="month" 
            value={month} 
            onChange={(e) => setMonth(e.target.value)} 
            className="border p-2 rounded-lg shadow-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white font-medium" 
        />
      </header>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-xs font-bold text-slate-400 uppercase">Total Karyawan</span>
              <p className="text-xl font-bold text-slate-800">{employees.length}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-xs font-bold text-slate-400 uppercase">Total Sakit</span>
              <p className="text-xl font-bold text-amber-600">{stats.totalSick} <span className="text-xs text-slate-400 font-normal">hari</span></p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-xs font-bold text-slate-400 uppercase">Total Alfa</span>
              <p className="text-xl font-bold text-red-600">{stats.totalAlpha} <span className="text-xs text-slate-400 font-normal">hari</span></p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-xs font-bold text-slate-400 uppercase">Total Lembur</span>
              <p className="text-xl font-bold text-blue-600">{stats.totalOT} <span className="text-xs text-slate-400 font-normal">jam</span></p>
          </div>
      </div>

      {isLocked && (
          <div className="bg-red-50 text-red-700 p-4 rounded-xl font-medium border border-red-100 flex items-center gap-2">
              <i className="fa-solid fa-lock"></i>
              Periode ini terkunci karena penggajian sudah ditutup (Closed).
          </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left whitespace-nowrap">
                <thead className="bg-slate-50 text-xs uppercase font-semibold text-slate-500 border-b">
                    <tr>
                        <th className="px-4 py-4 sticky left-0 bg-slate-50 z-10 w-48 border-r">Karyawan</th>
                        <th className="px-2 py-4 text-center bg-blue-50/50 border-r w-20">Hari Kerja</th>
                        
                        {/* Absence Breakdown */}
                        <th colSpan={3} className="px-2 py-2 text-center bg-amber-50/50 border-r border-b">Ketidakhadiran (Input)</th>
                        
                        {/* Recap */}
                        <th colSpan={2} className="px-2 py-2 text-center bg-emerald-50/50 border-r border-b">Rekapitulasi (Auto)</th>
                        
                        {/* Extras */}
                        <th colSpan={3} className="px-2 py-2 text-center bg-gray-50/50 border-b">Tambahan</th>
                    </tr>
                    <tr>
                        {/* Sub-headers corresponding to groups */}
                        <th className="px-4 py-2 sticky left-0 bg-slate-50 z-10 border-r"></th>
                        <th className="px-2 py-2 text-center bg-blue-50/50 border-r">Total</th>
                        
                        {/* Absence Cols */}
                        <th className="px-2 py-2 text-center w-16 bg-amber-50/30">Sakit</th>
                        <th className="px-2 py-2 text-center w-16 bg-amber-50/30">Izin</th>
                        <th className="px-2 py-2 text-center w-16 bg-amber-50/30 border-r text-red-500">Alfa</th>
                        
                        {/* Recap Cols */}
                        <th className="px-2 py-2 text-center w-20 bg-emerald-50/30 font-bold text-red-500">T. Absen</th>
                        <th className="px-2 py-2 text-center w-20 bg-emerald-50/30 font-bold text-emerald-600 border-r">Hadir</th>
                        
                        {/* Extras Cols */}
                        <th className="px-2 py-2 text-center w-20">Lembur (Jam)</th>
                        <th className="px-2 py-2 text-center w-16">Shift Mlm</th>
                        <th className="px-2 py-2 text-center w-16">Tgs. Lap</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {employees.map(emp => {
                        const rec = getRecord(emp.id);
                        const totalAbsent = (rec.sickDays || 0) + (rec.permissionDays || 0) + (rec.alphaDays || 0);
                        
                        return (
                            <tr key={emp.id} className="hover:bg-slate-50 transition-colors">
                                <td className="px-4 py-3 sticky left-0 bg-white border-r group-hover:bg-slate-50">
                                    <div className="font-bold text-slate-700">{emp.name}</div>
                                    <div className="text-[10px] text-slate-400">{emp.division}</div>
                                </td>
                                
                                {/* Working Days Input */}
                                <td className="px-2 py-3 text-center bg-blue-50/10 border-r">
                                    <input 
                                        type="number" 
                                        className="w-14 text-center border border-slate-300 rounded p-1.5 focus:ring-2 focus:ring-blue-500 outline-none text-slate-700 font-medium" 
                                        value={rec.workingDays} 
                                        onChange={e => handleUpdate(emp.id, 'workingDays', +e.target.value)} 
                                        disabled={isLocked}
                                    />
                                </td>

                                {/* Absence Inputs */}
                                <td className="px-2 py-3 text-center bg-amber-50/10">
                                    <input type="number" className="w-12 text-center border border-slate-200 rounded p-1 focus:border-amber-400 outline-none" value={rec.sickDays} onChange={e => handleUpdate(emp.id, 'sickDays', +e.target.value)} disabled={isLocked}/>
                                </td>
                                <td className="px-2 py-3 text-center bg-amber-50/10">
                                    <input type="number" className="w-12 text-center border border-slate-200 rounded p-1 focus:border-amber-400 outline-none" value={rec.permissionDays} onChange={e => handleUpdate(emp.id, 'permissionDays', +e.target.value)} disabled={isLocked}/>
                                </td>
                                <td className="px-2 py-3 text-center bg-amber-50/10 border-r">
                                    <input type="number" className="w-12 text-center border border-red-200 text-red-600 font-bold rounded p-1 focus:ring-2 focus:ring-red-200 outline-none" value={rec.alphaDays} onChange={e => handleUpdate(emp.id, 'alphaDays', +e.target.value)} disabled={isLocked}/>
                                </td>

                                {/* Recap (Read Only) */}
                                <td className="px-2 py-3 text-center font-bold text-red-500 bg-emerald-50/10">
                                    {totalAbsent}
                                </td>
                                <td className="px-2 py-3 text-center font-bold text-emerald-600 bg-emerald-50/10 border-r text-lg">
                                    {rec.presentDays}
                                </td>

                                {/* Extras Inputs */}
                                <td className="px-2 py-3 text-center">
                                    <input type="number" className="w-14 text-center border border-blue-200 text-blue-600 font-bold rounded p-1 focus:ring-2 focus:ring-blue-100 outline-none" value={rec.overtimeHours} onChange={e => handleUpdate(emp.id, 'overtimeHours', +e.target.value)} disabled={isLocked}/>
                                </td>
                                <td className="px-2 py-3 text-center">
                                    <input type="number" className="w-12 text-center border border-slate-200 rounded p-1 focus:border-blue-400 outline-none" value={rec.shiftNightCount} onChange={e => handleUpdate(emp.id, 'shiftNightCount', +e.target.value)} disabled={isLocked}/>
                                </td>
                                <td className="px-2 py-3 text-center">
                                    <input type="number" className="w-12 text-center border border-slate-200 rounded p-1 focus:border-blue-400 outline-none" value={rec.fieldTasks} onChange={e => handleUpdate(emp.id, 'fieldTasks', +e.target.value)} disabled={isLocked}/>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
        {employees.length === 0 && <div className="p-8 text-center text-slate-400">Belum ada data karyawan.</div>}
      </div>
    </div>
  );
};

export default AttendancePage;
