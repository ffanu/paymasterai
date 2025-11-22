
import React, { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../../services/store';
import { Role } from '../../types';
import { INITIAL_PTKP_RATES, DEFAULT_COMPANY } from '../../constants';

const SettingsPage = () => {
  const { currentUser, company, ptkpRates, allowanceTemplates, updateCompanySettings, updatePTKPRates, addAllowanceTemplate, deleteAllowanceTemplate, backupData, restoreData } = useStore();
  const [searchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'profile';
  
  // Initialize with fallback
  const [formData, setFormData] = useState(company || DEFAULT_COMPANY);
  const [ptkpData, setPtkpData] = useState(ptkpRates || INITIAL_PTKP_RATES);
  
  // New Allowance Form State
  const [newAllowance, setNewAllowance] = useState({ name: '', amount: 0, isTaxable: true });
  
  const [isDirty, setIsDirty] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (company) setFormData(company);
    if (ptkpRates) setPtkpData(ptkpRates);
  }, [company, ptkpRates]);

  if (!currentUser || currentUser.role !== Role.SUPERADMIN) {
      return <div className="p-8 text-center">Akses Ditolak. Hanya Superadmin.</div>;
  }

  if (!ptkpData || !formData) return <div className="p-8 text-center">Memuat Pengaturan...</div>;

  const handleCompanyChange = (field: string, value: any) => {
      setFormData(prev => ({ ...prev, [field]: value }));
      setIsDirty(true);
  };

  const handlePtkpChange = (key: string, value: number) => {
      setPtkpData(prev => ({ ...prev, [key]: value }));
      setIsDirty(true);
  };

  const handleSave = (e: React.FormEvent) => {
      e.preventDefault();
      updateCompanySettings(formData);
      updatePTKPRates(ptkpData);
      setIsDirty(false);
      alert("Pengaturan berhasil disimpan.");
  };
  
  const handleAddAllowance = (e: React.FormEvent) => {
      e.preventDefault();
      if (newAllowance.name && newAllowance.amount > 0) {
          addAllowanceTemplate({
              name: newAllowance.name,
              amount: newAllowance.amount,
              isTaxable: newAllowance.isTaxable,
              type: 'ALLOWANCE'
          });
          setNewAllowance({ name: '', amount: 0, isTaxable: true });
      }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files?.[0]) {
          if(confirm("PERINGATAN: Memulihkan data akan menimpa semua data saat ini. Lanjutkan?")) {
              await restoreData(e.target.files[0]);
          }
      }
  };

  return (
    <div className="space-y-8 animate-in pb-12">
      <header>
        <h1 className="text-2xl font-bold text-slate-800">Pengaturan Sistem</h1>
        <p className="text-slate-500">Konfigurasi perusahaan, parameter gaji, dan data</p>
      </header>

      {/* Tabs Header */}
      <div className="flex gap-2 border-b border-slate-200 overflow-x-auto">
          <button onClick={() => window.history.pushState(null,'', '?tab=profile')} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab==='profile' ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
              Profil Perusahaan
          </button>
          <button onClick={() => window.history.pushState(null,'', '?tab=finance')} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab==='finance' ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
              PTKP & Lembur
          </button>
          <button onClick={() => window.history.pushState(null,'', '?tab=allowance')} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab==='allowance' ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
              Tunjangan Tetap
          </button>
          <button onClick={() => window.history.pushState(null,'', '?tab=backup')} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab==='backup' ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
              Backup & Restore
          </button>
      </div>

      <form onSubmit={handleSave}>
        {/* PROFILE TAB */}
        {activeTab === 'profile' && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm animate-in">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="col-span-2">
                      <h3 className="font-bold text-slate-800 mb-4">Informasi Dasar</h3>
                  </div>
                  <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Nama Perusahaan</label>
                      <input type="text" value={formData.name} onChange={e => handleCompanyChange('name', e.target.value)} className="input-field w-full border border-slate-300 p-2 rounded" required />
                  </div>
                  <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Nomor Telepon</label>
                      <input type="text" value={formData.phone} onChange={e => handleCompanyChange('phone', e.target.value)} className="input-field w-full border border-slate-300 p-2 rounded" />
                  </div>
                  <div className="col-span-2">
                      <label className="block text-sm font-medium text-slate-700 mb-1">Alamat Lengkap</label>
                      <textarea value={formData.address} onChange={e => handleCompanyChange('address', e.target.value)} rows={3} className="input-field w-full border border-slate-300 p-2 rounded" />
                  </div>
              </div>
          </div>
        )}

        {/* FINANCE TAB */}
        {activeTab === 'finance' && (
          <div className="space-y-6 animate-in">
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                  <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><i className="fa-solid fa-clock text-blue-500"></i> Pengaturan Lembur</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">Pembagi Upah (Jam)</label>
                          <input type="number" value={formData.overtimeRate} onChange={e => handleCompanyChange('overtimeRate', Number(e.target.value))} className="input-field w-full border border-slate-300 p-2 rounded" placeholder="173" />
                      </div>
                      <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">Pengali Jam Pertama</label>
                          <input type="number" step="0.1" value={formData.overtimeMultiplierFirst} onChange={e => handleCompanyChange('overtimeMultiplierFirst', Number(e.target.value))} className="input-field w-full border border-slate-300 p-2 rounded" />
                      </div>
                      <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">Pengali Jam Berikutnya</label>
                          <input type="number" step="0.1" value={formData.overtimeMultiplierNext} onChange={e => handleCompanyChange('overtimeMultiplierNext', Number(e.target.value))} className="input-field w-full border border-slate-300 p-2 rounded" />
                      </div>
                  </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                  <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><i className="fa-solid fa-calculator text-emerald-500"></i> Tarif PTKP (Tahunan)</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {Object.entries(ptkpData).map(([key, val]) => (
                          <div key={key}>
                              <label className="block text-xs font-bold text-slate-500 mb-1">{key}</label>
                              <input 
                                type="number" 
                                value={val} 
                                onChange={e => handlePtkpChange(key, Number(e.target.value))} 
                                className="w-full border border-slate-200 rounded px-2 py-1 text-sm"
                              />
                          </div>
                      ))}
                  </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                   <h3 className="font-bold text-slate-800 mb-4">Insentif & BPJS</h3>
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">BPJS Karyawan (%)</label>
                          <input type="number" step="0.1" value={formData.bpjsRate} onChange={e => handleCompanyChange('bpjsRate', Number(e.target.value))} className="input-field w-full border border-slate-300 p-2 rounded" />
                      </div>
                      <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">Shift Malam (Rp)</label>
                          <input type="number" value={formData.nightShiftIncentive} onChange={e => handleCompanyChange('nightShiftIncentive', Number(e.target.value))} className="input-field w-full border border-slate-300 p-2 rounded" />
                      </div>
                      <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">Tugas Lapangan (Rp)</label>
                          <input type="number" value={formData.fieldTaskIncentive} onChange={e => handleCompanyChange('fieldTaskIncentive', Number(e.target.value))} className="input-field w-full border border-slate-300 p-2 rounded" />
                      </div>
                   </div>
              </div>
          </div>
        )}

        {/* ALLOWANCE TAB */}
        {activeTab === 'allowance' && (
            <div className="space-y-6 animate-in">
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-4">Tambah Tunjangan Baru</h3>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-slate-700 mb-1">Nama Tunjangan</label>
                            <input 
                                type="text" 
                                value={newAllowance.name} 
                                onChange={e => setNewAllowance({...newAllowance, name: e.target.value})}
                                placeholder="Contoh: Tunjangan Makan"
                                className="w-full border border-slate-300 rounded px-3 py-2"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Nominal (Rp)</label>
                            <input 
                                type="number" 
                                value={newAllowance.amount} 
                                onChange={e => setNewAllowance({...newAllowance, amount: Number(e.target.value)})}
                                className="w-full border border-slate-300 rounded px-3 py-2"
                            />
                        </div>
                        <button onClick={handleAddAllowance} className="bg-blue-600 text-white px-4 py-2 rounded font-bold hover:bg-blue-700">
                            <i className="fa-solid fa-plus mr-1"></i> Tambah
                        </button>
                    </div>
                    <div className="mt-3">
                        <label className="flex items-center gap-2 text-sm text-slate-700">
                            <input 
                                type="checkbox" 
                                checked={newAllowance.isTaxable} 
                                onChange={e => setNewAllowance({...newAllowance, isTaxable: e.target.checked})}
                                className="rounded text-blue-600 focus:ring-blue-500"
                            />
                            Kena Pajak (Taxable)
                        </label>
                    </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                            <tr>
                                <th className="px-6 py-4">Nama Komponen</th>
                                <th className="px-6 py-4">Nominal (Default)</th>
                                <th className="px-6 py-4">Pajak</th>
                                <th className="px-6 py-4 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {allowanceTemplates && allowanceTemplates.length > 0 ? (
                                allowanceTemplates.map(t => (
                                    <tr key={t.id} className="hover:bg-slate-50">
                                        <td className="px-6 py-4 font-medium text-slate-800">{t.name}</td>
                                        <td className="px-6 py-4 text-slate-600">Rp {t.amount.toLocaleString('id-ID')}</td>
                                        <td className="px-6 py-4">
                                            {t.isTaxable ? 
                                                <span className="bg-red-100 text-red-700 text-xs px-2 py-1 rounded font-bold">Ya</span> : 
                                                <span className="bg-emerald-100 text-emerald-700 text-xs px-2 py-1 rounded font-bold">Tidak</span>
                                            }
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button 
                                                type="button"
                                                onClick={() => {
                                                    if(confirm(`Hapus ${t.name}? Karyawan yang sudah memiliki tunjangan ini tidak akan terpengaruh.`)) {
                                                        deleteAllowanceTemplate(t.id);
                                                    }
                                                }} 
                                                className="text-red-400 hover:text-red-600"
                                            >
                                                <i className="fa-solid fa-trash"></i>
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr><td colSpan={4} className="p-6 text-center text-slate-400">Belum ada template tunjangan.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        )}

        {/* BACKUP TAB */}
        {activeTab === 'backup' && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm animate-in">
                <h2 className="text-lg font-bold text-slate-800 mb-4">Pemeliharaan Sistem</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-blue-50 p-6 rounded-xl border border-blue-100">
                        <h3 className="font-bold text-blue-900 mb-2"><i className="fa-solid fa-download mr-2"></i>Backup Data</h3>
                        <p className="text-sm text-blue-700 mb-4">Unduh file .enc terenkripsi berisi seluruh data database.</p>
                        <button type="button" onClick={backupData} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-blue-700">
                            Download Backup
                        </button>
                    </div>
                    <div className="bg-amber-50 p-6 rounded-xl border border-amber-100">
                        <h3 className="font-bold text-amber-900 mb-2"><i className="fa-solid fa-upload mr-2"></i>Restore Data</h3>
                        <p className="text-sm text-amber-700 mb-4">Pulihkan sistem dari file backup sebelumnya.</p>
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".enc,.json" className="hidden" />
                        <button type="button" onClick={() => fileInputRef.current?.click()} className="bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-amber-700">
                            Upload File
                        </button>
                    </div>
                </div>
            </div>
        )}

        {activeTab !== 'backup' && activeTab !== 'allowance' && (
            <div className="mt-6 flex justify-end">
                <button 
                    type="submit"
                    disabled={!isDirty}
                    className={`px-6 py-2 rounded-lg font-bold shadow-md transition-all ${isDirty ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}
                >
                    Simpan Perubahan
                </button>
            </div>
        )}
      </form>
    </div>
  );
};

export default SettingsPage;
