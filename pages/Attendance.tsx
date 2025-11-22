import React, { useState } from 'react';
import { useStore } from '../services/store';
import { Role, AttendanceRecord } from '../types';
import { DEFAULT_WORKING_DAYS } from '../constants';

const Attendance = () => {
  const { users, attendance, updateAttendance } = useStore();
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  
  // Bulk Selection State
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkAbsent, setBulkAbsent] = useState<string>('');
  const [bulkWorking, setBulkWorking] = useState<string>('');

  // Only employees need attendance
  const employees = users.filter(u => u.role === Role.EMPLOYEE);

  const getRecord = (empId: string): AttendanceRecord => {
    return attendance.find(a => a.employeeId === empId && a.month === selectedMonth) || {
      id: '',
      employeeId: empId,
      month: selectedMonth,
      workingDays: DEFAULT_WORKING_DAYS,
      presentDays: DEFAULT_WORKING_DAYS,
      sickDays: 0,
      permissionDays: 0,
      alphaDays: 0,
      absentDays: 0,
      overtimeHours: 0,
      lateArrivals: 0,
      shiftNightCount: 0,
      fieldTasks: 0
    };
  };

  const handleChange = (empId: string, field: keyof AttendanceRecord, value: number) => {
    const current = getRecord(empId);
    updateAttendance({
      ...current,
      [field]: value
    });
  };

  // Selection Handlers
  const toggleSelectAll = () => {
    if (selectedIds.size === employees.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(employees.map(e => e.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const handleBulkApply = () => {
    const working = parseInt(bulkWorking);
    const absent = parseInt(bulkAbsent);

    if (isNaN(working) && isNaN(absent)) return;

    employees.forEach(emp => {
      if (selectedIds.has(emp.id)) {
        const current = getRecord(emp.id);
        updateAttendance({
          ...current,
          workingDays: !isNaN(working) ? working : current.workingDays,
          absentDays: !isNaN(absent) ? absent : current.absentDays
        });
      }
    });

    // Reset bulk inputs
    setBulkAbsent('');
    setBulkWorking('');
    // Clear selection after apply
    setSelectedIds(new Set());
  };

  return (
    <div className="space-y-6">
       <header className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Attendance Management</h1>
          <p className="text-slate-500">Input absent days for salary calculation</p>
        </div>
        <input 
          type="month" 
          value={selectedMonth} 
          onChange={(e) => {
            setSelectedMonth(e.target.value);
            setSelectedIds(new Set());
          }}
          className="border border-slate-300 rounded-lg px-4 py-2 text-sm bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </header>

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl flex flex-col md:flex-row items-center gap-4 shadow-sm transition-all">
          <div className="flex items-center gap-2 font-semibold text-blue-800">
            <span className="bg-blue-200 text-blue-800 px-2 py-0.5 rounded text-xs">{selectedIds.size}</span>
            <span>Selected</span>
          </div>
          
          <div className="h-6 w-px bg-blue-200 hidden md:block"></div>

          <div className="flex flex-wrap items-center gap-3 flex-1">
             <div className="flex items-center gap-2">
               <label className="text-xs font-medium text-blue-700 whitespace-nowrap">Set Working Days:</label>
               <input 
                  type="number" 
                  placeholder="-"
                  className="w-16 border border-blue-200 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                  value={bulkWorking}
                  onChange={(e) => setBulkWorking(e.target.value)}
               />
             </div>
             <div className="flex items-center gap-2">
               <label className="text-xs font-medium text-blue-700 whitespace-nowrap">Set Absent Days:</label>
               <input 
                  type="number" 
                  placeholder="-"
                  className="w-16 border border-blue-200 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                  value={bulkAbsent}
                  onChange={(e) => setBulkAbsent(e.target.value)}
               />
             </div>
             <div className="flex items-center gap-2 ml-auto md:ml-0">
                <button 
                    onClick={handleBulkApply}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded-lg text-sm font-medium transition-colors shadow-sm"
                >
                    Apply
                </button>
                <button 
                    onClick={() => setSelectedIds(new Set())}
                    className="text-blue-600 hover:text-blue-800 text-sm underline decoration-blue-300 underline-offset-2"
                >
                    Cancel
                </button>
             </div>
          </div>
        </div>
      )}

      <div className="bg-white shadow-sm rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500">
            <tr>
              <th className="px-6 py-4 w-10">
                <input 
                  type="checkbox" 
                  checked={employees.length > 0 && selectedIds.size === employees.length}
                  onChange={toggleSelectAll}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer w-4 h-4"
                />
              </th>
              <th className="px-6 py-4">Employee</th>
              <th className="px-6 py-4">Total Working Days</th>
              <th className="px-6 py-4">Absent Days</th>
              <th className="px-6 py-4 text-right">Effective Days</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {employees.map(emp => {
              const record = getRecord(emp.id);
              const effective = record.workingDays - record.absentDays;
              const isSelected = selectedIds.has(emp.id);
              
              return (
                <tr key={emp.id} className={`hover:bg-slate-50 transition-colors ${isSelected ? 'bg-blue-50/30' : ''}`}>
                  <td className="px-6 py-4">
                    <input 
                      type="checkbox" 
                      checked={isSelected}
                      onChange={() => toggleSelect(emp.id)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer w-4 h-4"
                    />
                  </td>
                  <td className="px-6 py-4 font-medium text-slate-800">{emp.name}</td>
                  <td className="px-6 py-4">
                    <input 
                      type="number" 
                      min="1"
                      max="31"
                      className="w-20 border border-slate-300 rounded px-2 py-1 text-center focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      value={record.workingDays}
                      onChange={(e) => handleChange(emp.id, 'workingDays', parseInt(e.target.value) || 0)}
                    />
                  </td>
                  <td className="px-6 py-4">
                     <input 
                      type="number" 
                      min="0"
                      max={record.workingDays}
                      className="w-20 border border-red-300 rounded px-2 py-1 text-center focus:ring-2 focus:ring-red-500 focus:outline-none text-red-600 font-medium"
                      value={record.absentDays}
                      onChange={(e) => handleChange(emp.id, 'absentDays', parseInt(e.target.value) || 0)}
                    />
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-blue-600">
                    {effective}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {employees.length === 0 && (
          <div className="p-8 text-center text-slate-400">No employees found</div>
        )}
      </div>
    </div>
  );
};

export default Attendance;