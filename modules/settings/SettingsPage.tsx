import React, { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../../services/store';
import { Role, BCASettings } from '../../types';
import { INITIAL_PTKP_RATES, DEFAULT_COMPANY } from '../../constants';
import AllowanceManager from './AllowanceManager';

const SettingsPage = () => {
  const { currentUser, company, ptkpRates, updateCompanySettings, updatePTKPRates, backupData, restoreData } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'profile';
  
  // Initialize with fallback
  const [formData, setFormData] = useState(company || DEFAULT_COMPANY);
  const [ptkpData, setPtkpData] = useState(ptkpRates || INITIAL_PTKP_RATES);
  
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

  const handleBCAChange = (field: keyof BCASettings, value: any) => {
      setFormData(prev => ({
          ...prev,
          bcaSettings: {
              ...prev.bcaSettings!,
              [field]: value
          }
      }));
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

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files?.[0]) {
          if(confirm("PERINGATAN: Memulihkan data akan menimpa semua data saat ini. Lanjutkan?")) {
              await restoreData(e.target.files[0]);
          }
      }
  };

  // Reusable Styles
  const inputClass = "w-full border border-slate-300 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all shadow-sm text-slate-700 bg-white";
  const labelClass = "block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5";
  const cardClass = "bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden";
  const tabClass = (isActive: boolean) => `px-6 py-3 text-sm font-bold border-b-2 transition-all duration-200 flex items-center gap-2 ${isActive ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`;

  return (
    <div className="space-y-8 animate-in pb-12">
      <header>
        <h1 className="text-2xl font-bold text-slate-800">Pengaturan Sistem</h1>
        <p className="text-slate-500">Konfigurasi perusahaan, parameter gaji, dan data</p>
      </header>

      {/* Tabs Header */}
      <div className="flex border-b border-slate-200 overflow-x-auto bg-white rounded-t-xl shadow-sm">
          <button onClick={() => setSearchParams({ tab: 'profile' })} className={tabClass(activeTab==='profile')}>
              <i className="fa-solid fa-building"></i> Profil Perusahaan
          </button>
          <button onClick={() => setSearchParams({ tab: 'finance' })} className={tabClass(activeTab==='finance')}>
              <i className="fa-solid fa-coins"></i> Keuangan & Gaji
          </button>
          <button onClick={() => setSearchParams({ tab: 'bank' })} className={tabClass(activeTab==='bank')}>
              <i className="fa-solid fa-university"></i> Integrasi Bank
          </button>
          <button onClick={() => setSearchParams({ tab: 'backup' })} className={tabClass(activeTab==='backup')}>
              <i className="fa-solid fa-database"></i> Backup & Restore
          </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* PROFILE TAB */}
        {activeTab === 'profile' && (
          <div className={`${cardClass} p-8 animate-in`}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="col-span-1 md:col-span-2 border-b border-slate-100 pb-4 mb-2">
                      <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center text-sm">
                              <i className="fa-solid fa-id-card"></i>
                          </div>
                          Informasi Dasar
                      </h3>
                      <p className="text-sm text-slate-500 mt-1 ml-10">Detail identitas perusahaan untuk kop surat dan laporan.</p>
                  </div>
                  
                  <div>
                      <label className={labelClass}>Nama Perusahaan</label>
                      <input type="text" value={formData.name} onChange={e => handleCompanyChange('name', e.target.value)} className={inputClass} required />
                  </div>
                  <div>
                      <label className={labelClass}>Nomor Telepon</label>
                      <input type="text" value={formData.phone} onChange={e => handleCompanyChange('phone', e.target.value)} className={inputClass} />
                  </div>
                  <div className="col-span-1 md:col-span-2">
                      <label className={labelClass}>Alamat Lengkap</label>
                      <textarea value={formData.address} onChange={e => handleCompanyChange('address', e.target.value)} rows={3} className={inputClass} />
                  </div>
              </div>
          </div>
        )}

        {/* FINANCE TAB */}
        {activeTab === 'finance' && (
          <div className="space-y-6 animate-in">
              {/* Overtime Section */}
              <div className={`${cardClass} p-6`}>
                  <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                      <i className="fa-solid fa-clock text-blue-500"></i> Pengaturan Lembur
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div>
                          <label className={labelClass}>Pembagi Upah (Jam)</label>
                          <div className="relative">
                              <input type="number" value={formData.overtimeRate} onChange={e => handleCompanyChange('overtimeRate', Number(e.target.value))} className={inputClass} placeholder="173" />
                              <span className="absolute right-3 top-2.5 text-slate-400 text-sm font-medium">Jam</span>
                          </div>
                      </div>
                      <div>
                          <label className={labelClass}>Pengali Jam Pertama</label>
                          <input type="number" step="0.1" value={formData.overtimeMultiplierFirst} onChange={e => handleCompanyChange('overtimeMultiplierFirst', Number(e.target.value))} className={inputClass} />
                      </div>
                      <div>
                          <label className={labelClass}>Pengali Jam Berikutnya</label>
                          <input type="number" step="0.1" value={formData.overtimeMultiplierNext} onChange={e => handleCompanyChange('overtimeMultiplierNext', Number(e.target.value))} className={inputClass} />
                      </div>
                  </div>
              </div>

              {/* PTKP Section */}
              <div className={`${cardClass} p-6`}>
                  <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                      <i className="fa-solid fa-calculator text-emerald-500"></i> Tarif PTKP (Tahunan)
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {Object.entries(ptkpData).map(([key, val]) => (
                          <div key={key}>
                              <label className={`${labelClass} text-slate-400`}>{key}</label>
                              <input 
                                type="number" 
                                value={val} 
                                onChange={e => handlePtkpChange(key, Number(e.target.value))} 
                                className={`${inputClass} px-3 py-2 text-right font-mono`}
                              />
                          </div>
                      ))}
                  </div>
              </div>

              {/* Incentives Section */}
              <div className={`${cardClass} p-6`}>
                   <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                       <i className="fa-solid fa-sack-dollar text-amber-500"></i> Insentif & BPJS
                   </h3>
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div>
                          <label className={labelClass}>BPJS Karyawan (%)</label>
                          <div className="relative">
                              <input type="number" step="0.1" value={formData.bpjsRate} onChange={e => handleCompanyChange('bpjsRate', Number(e.target.value))} className={inputClass} />
                              <span className="absolute right-3 top-2.5 text-slate-400 text-sm font-bold">%</span>
                          </div>
                      </div>
                      <div>
                          <label className={labelClass}>Shift Malam (Rp/Shift)</label>
                          <input type="number" value={formData.nightShiftIncentive} onChange={e => handleCompanyChange('nightShiftIncentive', Number(e.target.value))} className={inputClass} />
                      </div>
                      <div>
                          <label className={labelClass}>Tugas Lapangan (Rp/Task)</label>
                          <input type="number" value={formData.fieldTaskIncentive} onChange={e => handleCompanyChange('fieldTaskIncentive', Number(e.target.value))} className={inputClass} />
                      </div>
                   </div>
              </div>

              {/* Salary Components Section (Merged from Allowance) */}
              <AllowanceManager 
                title="Manajemen Komponen Gaji" 
                subtitle="Kelola template untuk tunjangan tetap, bonus, komisi, dan komponen pendapatan lainnya."
              />
          </div>
        )}

        {/* BANK INTEGRATION TAB */}
        {activeTab === 'bank' && (
            <div className={`${cardClass} p-8 animate-in`}>
                <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center text-xl">
                        <i className="fa-solid fa-building-columns"></i>
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-800">Integrasi Payroll BCA</h2>
                        <p className="text-xs text-slate-500">Konfigurasi API Key untuk transfer gaji otomatis ke karyawan</p>
                    </div>
                </div>

                <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 mb-6 flex items-start gap-3">
                    <i className="fa-solid fa-circle-info text-blue-500 mt-0.5"></i>
                    <p className="text-sm text-blue-700">
                        Fitur ini menggunakan API BCA untuk melakukan transfer massal. Pastikan Anda telah mendaftarkan Corporate ID dan mendapatkan kredensial API dari portal developer BCA.
                    </p>
                </div>

                <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-4">
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input 
                                type="checkbox" 
                                checked={formData.bcaSettings?.isEnabled} 
                                onChange={e => handleBCAChange('isEnabled', e.target.checked)}
                                className="sr-only peer" 
                            />
                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                            <span className="ml-3 text-sm font-medium text-slate-700">Aktifkan Integrasi BCA</span>
                        </label>
                    </div>

                    <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 transition-opacity ${!formData.bcaSettings?.isEnabled ? 'opacity-50 pointer-events-none' : ''}`}>
                        <div>
                            <label className={labelClass}>Corporate ID</label>
                            <input 
                                type="text" 
                                value={formData.bcaSettings?.corporateId || ''} 
                                onChange={e => handleBCAChange('corporateId', e.target.value)} 
                                className={inputClass} 
                                placeholder="Contoh: BCA12345"
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Client ID</label>
                            <input 
                                type="password" 
                                value={formData.bcaSettings?.clientId || ''} 
                                onChange={e => handleBCAChange('clientId', e.target.value)} 
                                className={inputClass} 
                                placeholder="••••••••"
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Client Secret</label>
                            <input 
                                type="password" 
                                value={formData.bcaSettings?.clientSecret || ''} 
                                onChange={e => handleBCAChange('clientSecret', e.target.value)} 
                                className={inputClass} 
                                placeholder="••••••••"
                            />
                        </div>
                        <div>
                            <label className={labelClass}>API Key</label>
                            <input 
                                type="password" 
                                value={formData.bcaSettings?.apiKey || ''} 
                                onChange={e => handleBCAChange('apiKey', e.target.value)} 
                                className={inputClass} 
                                placeholder="••••••••"
                            />
                        </div>
                    </div>
                </div>
            </div>
        )}

        {/* BACKUP TAB */}
        {activeTab === 'backup' && (
            <div className={`${cardClass} p-8 animate-in`}>
                <h2 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                    <i className="fa-solid fa-shield-halved text-blue-500"></i> Pemeliharaan & Keamanan Data
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-blue-50 p-6 rounded-xl border border-blue-100 relative overflow-hidden group">
                        <div className="absolute right-0 top-0 p-4 text-blue-200 opacity-20 text-6xl group-hover:scale-110 transition-transform">
                            <i className="fa-solid fa-cloud-arrow-down"></i>
                        </div>
                        <h3 className="font-bold text-blue-900 mb-2 text-lg">Backup Data</h3>
                        <p className="text-sm text-blue-700 mb-6 leading-relaxed">
                            Unduh file terenkripsi (.enc) yang berisi seluruh database sistem (Karyawan, Absensi, Gaji).
                            Simpan file ini di tempat aman.
                        </p>
                        <button type="button" onClick={backupData} className="bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-bold hover:bg-blue-700 shadow-md transition-all flex items-center gap-2">
                            <i className="fa-solid fa-download"></i> Download Backup
                        </button>
                    </div>
                    
                    <div className="bg-amber-50 p-6 rounded-xl border border-amber-100 relative overflow-hidden group">
                        <div className="absolute right-0 top-0 p-4 text-amber-200 opacity-20 text-6xl group-hover:scale-110 transition-transform">
                            <i className="fa-solid fa-cloud-arrow-up"></i>
                        </div>
                        <h3 className="font-bold text-amber-900 mb-2 text-lg">Restore Data</h3>
                        <p className="text-sm text-amber-800 mb-6 leading-relaxed">
                            Pulihkan sistem dari file backup sebelumnya. <br/>
                            <span className="font-bold text-red-600">Perhatian:</span> Tindakan ini akan menimpa data saat ini.
                        </p>
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".enc,.json" className="hidden" />
                        <button type="button" onClick={() => fileInputRef.current?.click()} className="bg-amber-600 text-white px-5 py-2.5 rounded-lg text-sm font-bold hover:bg-amber-700 shadow-md transition-all flex items-center gap-2">
                            <i className="fa-solid fa-upload"></i> Upload File Restore
                        </button>
                    </div>
                </div>
            </div>
        )}

        {activeTab !== 'backup' && (
            <div className="fixed bottom-6 right-6 md:absolute md:bottom-auto md:right-0 md:mt-6 flex justify-end z-10">
                <button 
                    type="submit"
                    disabled={!isDirty}
                    className={`px-8 py-3 rounded-xl font-bold shadow-lg transition-all flex items-center gap-2 transform hover:-translate-y-1 ${isDirty ? 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-blue-500/30' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
                >
                    <i className="fa-solid fa-save"></i> Simpan Perubahan
                </button>
            </div>
        )}
      </form>
    </div>
  );
};

export default SettingsPage;