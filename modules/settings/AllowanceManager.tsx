import React, { useState } from 'react';
import { useStore } from '../../services/store';

interface AllowanceManagerProps {
    title?: string;
    subtitle?: string;
}

const AllowanceManager = ({ title = "Tambah Template Komponen", subtitle }: AllowanceManagerProps) => {
  const { allowanceTemplates, addAllowanceTemplate, deleteAllowanceTemplate } = useStore();
  const [newAllowance, setNewAllowance] = useState({ name: '', amount: 0, isTaxable: true });

  const handleAddAllowance = (e: React.FormEvent) => {
    e.preventDefault();
    // Allow 0 amount for variable components (like Bonus/Commission placeholders)
    if (newAllowance.name && newAllowance.amount >= 0) {
      addAllowanceTemplate({
        name: newAllowance.name,
        amount: newAllowance.amount,
        isTaxable: newAllowance.isTaxable,
        type: 'ALLOWANCE'
      });
      setNewAllowance({ name: '', amount: 0, isTaxable: true });
    }
  };

  // Reusable Styles (matching SettingsPage)
  const inputClass = "w-full border border-slate-300 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all shadow-sm text-slate-700 bg-white";
  const labelClass = "block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5";
  const cardClass = "bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden";

  return (
    <div className="space-y-6 animate-in">
      <div className={`${cardClass} p-6`}>
        <h3 className="font-bold text-slate-800 mb-1 flex items-center gap-2">
          <i className="fa-solid fa-plus-circle text-blue-500"></i> {title}
        </h3>
        {subtitle && <p className="text-sm text-slate-500 mb-4 ml-7">{subtitle}</p>}
        
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end bg-slate-50 p-4 rounded-lg border border-slate-100">
          <div className="md:col-span-5">
            <label className={labelClass}>Nama Komponen</label>
            <input 
              type="text" 
              value={newAllowance.name} 
              onChange={e => setNewAllowance({...newAllowance, name: e.target.value})}
              placeholder="Contoh: Bonus Tahunan"
              className={inputClass}
            />
          </div>
          <div className="md:col-span-3">
            <label className={labelClass}>Nominal Default (Rp)</label>
            <input 
              type="number" 
              value={newAllowance.amount} 
              onChange={e => setNewAllowance({...newAllowance, amount: Number(e.target.value)})}
              className={inputClass}
              min="0"
            />
          </div>
          <div className="md:col-span-2 pb-3">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer select-none">
              <input 
                type="checkbox" 
                checked={newAllowance.isTaxable} 
                onChange={e => setNewAllowance({...newAllowance, isTaxable: e.target.checked})}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
              />
              Kena Pajak
            </label>
          </div>
          <div className="md:col-span-2">
            <button onClick={handleAddAllowance} className="w-full bg-blue-600 text-white px-4 py-2.5 rounded-lg font-bold hover:bg-blue-700 shadow-sm transition-all flex items-center justify-center gap-2">
              <i className="fa-solid fa-plus"></i> Tambah
            </button>
          </div>
        </div>
      </div>

      <div className={cardClass}>
        <div className="p-4 border-b border-slate-100 bg-slate-50">
            <h4 className="font-bold text-slate-700 text-sm">Daftar Komponen Tersedia</h4>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-white border-b border-slate-200 text-xs uppercase font-bold text-slate-500 tracking-wider">
            <tr>
              <th className="px-6 py-4">Nama Komponen</th>
              <th className="px-6 py-4 text-right">Nominal (Default)</th>
              <th className="px-6 py-4 text-center">Pajak</th>
              <th className="px-6 py-4 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {allowanceTemplates && allowanceTemplates.length > 0 ? (
              allowanceTemplates.map(t => (
                <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-bold text-slate-800">{t.name}</td>
                  <td className="px-6 py-4 text-right text-slate-600 font-mono">Rp {t.amount.toLocaleString('id-ID')}</td>
                  <td className="px-6 py-4 text-center">
                    {t.isTaxable ? 
                      <span className="bg-red-100 text-red-700 text-[10px] px-2 py-1 rounded-full font-bold border border-red-200">TAXABLE</span> : 
                      <span className="bg-emerald-100 text-emerald-700 text-[10px] px-2 py-1 rounded-full font-bold border border-emerald-200">NON-TAX</span>
                    }
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button 
                      type="button"
                      onClick={() => {
                        if(confirm(`Hapus ${t.name}? Karyawan yang sudah memiliki komponen ini tidak akan terpengaruh.`)) {
                          deleteAllowanceTemplate(t.id);
                        }
                      }} 
                      className="text-slate-400 hover:text-red-600 p-2 transition-colors rounded-full hover:bg-red-50"
                      title="Hapus Template"
                    >
                      <i className="fa-solid fa-trash-can"></i>
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr><td colSpan={4} className="p-8 text-center text-slate-400 italic">Belum ada komponen gaji didefinisikan.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AllowanceManager;