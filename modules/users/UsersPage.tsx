import React, { useState, useMemo, useRef } from 'react';
import { useStore } from '../../services/store';
import { Role, User, Division, PTKPStatus, SalaryHistory, SalaryComponent, TaxMethod, EmployeeDocument } from '../../types';
import EmployeeCard from './EmployeeCard';

const UsersPage = () => {
  const { 
    users, currentUser, allowanceTemplates, payrolls, calculatePayrollDraft,
    addUser, updateUserDetails, updateUserRole, addSalaryHistory, 
    uploadDocument, approveDocument, rejectDocument, deleteDocument 
  } = useStore();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<Partial<User>>({});
  const [selectedUserHistory, setSelectedUserHistory] = useState<User | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sorting State - Default to Name Ascending
  const [sortConfig, setSortConfig] = useState<{ key: keyof User, direction: 'asc' | 'desc' }>({ key: 'name', direction: 'asc' });

  // State for new history record
  const [newHistory, setNewHistory] = useState<Partial<SalaryHistory>>({ action: 'INCREMENT', notes: '' });

  const isAdmin = currentUser?.role === Role.ADMIN || currentUser?.role === Role.SUPERADMIN;

  const sortedUsers = useMemo(() => {
    let sortableItems = [...users];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];

        if (aValue === undefined || bValue === undefined) return 0;
        
        if (typeof aValue === 'string' && typeof bValue === 'string') {
             return sortConfig.direction === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
        }

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [users, sortConfig]);

  // Calculate Payroll Summary for Current Month
  const payrollSummaryMap = useMemo(() => {
      const currentMonth = new Date().toISOString().slice(0, 7);
      // Check if closed payroll exists, otherwise calc draft
      const closedRun = payrolls.find(p => p.month === currentMonth && p.isClosed);
      
      const slips = closedRun ? closedRun.slips : calculatePayrollDraft(currentMonth);
      
      const summaryMap: Record<string, { gross: number, deduction: number, net: number }> = {};
      
      slips.forEach(slip => {
          const deduction = slip.absenceDeduction + slip.bpjsDeduction + slip.taxPPh21 + slip.loanDeduction;
          summaryMap[slip.employeeId] = {
              gross: slip.grossIncome,
              deduction: deduction,
              net: slip.finalSalary
          };
      });
      
      return summaryMap;
  }, [payrolls, calculatePayrollDraft, users]); 

  const requestSort = (key: keyof User) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Calculate Total Loan Deductions for the selected user
  const totalLoanDeductions = useMemo(() => {
    if (!selectedUserHistory) return 0;
    return payrolls
        .filter(p => p.isClosed)
        .reduce((acc, run) => {
            const slip = run.slips.find(s => s.employeeId === selectedUserHistory.id);
            return acc + (slip ? slip.loanDeduction : 0);
        }, 0);
  }, [payrolls, selectedUserHistory]);

  if (!currentUser || (currentUser.role !== Role.SUPERADMIN && currentUser.role !== Role.ADMIN)) {
    return <div className="p-8 text-center">Akses Ditolak.</div>;
  }

  const handleAddUser = () => {
    setEditingUser({
        name: '',
        email: '',
        role: Role.EMPLOYEE,
        division: Division.HR_GA,
        ptkpStatus: PTKPStatus.TK0,
        taxMethod: TaxMethod.GROSS,
        position: 'Staff',
        baseSalary: 5000000,
        fixedAllowances: [],
        bankName: '',
        bankAccount: '',
        documents: []
    });
    setIsModalOpen(true);
  };

  const handleEdit = (user: User) => {
    setEditingUser({ ...user });
    setIsModalOpen(true);
  };

  const handleOpenHistory = (user: User) => {
    setSelectedUserHistory(user);
    setNewHistory({ 
        previousSalary: user.baseSalary, 
        newSalary: user.baseSalary,
        action: 'INCREMENT',
        date: new Date().toISOString().slice(0,10),
        notes: ''
    });
    setIsHistoryOpen(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUser.id) {
        const originalUser = users.find(u => u.id === editingUser.id);
        if (originalUser && originalUser.role !== editingUser.role && editingUser.role) {
            updateUserRole(editingUser.id, editingUser.role);
        }
        updateUserDetails(editingUser.id, editingUser);
    } else {
        if (editingUser.name && editingUser.email && editingUser.role) {
            addUser(editingUser as any);
        }
    }
    setIsModalOpen(false);
  };

  const handleAddHistory = (e: React.FormEvent) => {
      e.preventDefault();
      if (selectedUserHistory && newHistory.newSalary) {
          const record: SalaryHistory = {
              id: `sh-${Date.now()}`,
              date: newHistory.date!,
              action: newHistory.action as any,
              previousSalary: selectedUserHistory.baseSalary,
              newSalary: newHistory.newSalary,
              notes: newHistory.notes || '',
              changedBy: currentUser.id
          };
          
          addSalaryHistory(selectedUserHistory.id, record);
          updateUserDetails(selectedUserHistory.id, { baseSalary: newHistory.newSalary });
          
          setSelectedUserHistory(null);
          setIsHistoryOpen(false);
      }
  };

  const toggleAllowance = (template: SalaryComponent) => {
    if (!editingUser.fixedAllowances) editingUser.fixedAllowances = [];
    
    const exists = editingUser.fixedAllowances.some(a => a.name === template.name);
    
    let newAllowances;
    if (exists) {
        newAllowances = editingUser.fixedAllowances.filter(a => a.name !== template.name);
    } else {
        newAllowances = [...editingUser.fixedAllowances, { ...template, id: `ua-${Date.now()}` }];
    }
    setEditingUser({ ...editingUser, fixedAllowances: newAllowances });
  };

  // --- DOCUMENT HANDLERS ---
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0] && editingUser.id) {
          const file = e.target.files[0];
          const reader = new FileReader();
          setUploading(true);
          
          reader.onloadend = () => {
              // Simulate Upload to Store
              uploadDocument(editingUser.id!, file.name, reader.result as string, file.type === 'application/pdf' ? 'PDF' : 'IMAGE');
              
              // Optimistically update local state to show pending doc immediately
              const newDoc: EmployeeDocument = {
                  id: `temp-${Date.now()}`, // Temporary ID until re-fetch
                  name: file.name,
                  type: file.type === 'application/pdf' ? 'PDF' : 'IMAGE',
                  uploadedAt: new Date().toISOString(),
                  hasFile: true,
                  status: 'PENDING'
              };
              
              setEditingUser(prev => ({
                  ...prev,
                  documents: [newDoc, ...(prev.documents || [])]
              }));
              setUploading(false);
          };
          reader.readAsDataURL(file);
      }
  };

  const handleApproveDoc = (docId: string) => {
      if(!editingUser.id) return;
      approveDocument(editingUser.id, docId);
      // Local update
      setEditingUser(prev => ({
          ...prev,
          documents: prev.documents?.map(d => d.id === docId || d.id.startsWith('temp') ? {...d, status: 'APPROVED' as const} : d)
      }));
  };

  const handleRejectDoc = (docId: string) => {
      if(!editingUser.id) return;
      rejectDocument(editingUser.id, docId);
      // Local update
      setEditingUser(prev => ({
          ...prev,
          documents: prev.documents?.map(d => d.id === docId || d.id.startsWith('temp') ? {...d, status: 'REJECTED' as const} : d)
      }));
  };

  const handleDeleteDoc = (docId: string) => {
      if(!editingUser.id) return;
      if(confirm('Hapus dokumen ini?')) {
          deleteDocument(editingUser.id, docId);
          setEditingUser(prev => ({
              ...prev,
              documents: prev.documents?.filter(d => d.id !== docId)
          }));
      }
  };

  // Styles
  const labelClass = "block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wide";
  const inputClass = "input-field border border-slate-300 w-full p-2.5 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white text-sm shadow-sm";

  const getRoleBadge = (role: Role) => {
    switch(role) {
        case Role.SUPERADMIN: return 'bg-purple-100 text-purple-700 border-purple-200';
        case Role.ADMIN: return 'bg-blue-100 text-blue-700 border-blue-200';
        default: return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    }
  };

  return (
    <div className="space-y-6 animate-in">
      <header className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
            <h1 className="text-2xl font-bold text-slate-800">Manajemen Pengguna & Karyawan</h1>
            <p className="text-slate-500">Kelola akun, peran akses, dan detail karyawan</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-1 flex text-sm">
                <button 
                    onClick={() => setViewMode('grid')}
                    className={`px-3 py-1.5 rounded transition-all ${viewMode === 'grid' ? 'bg-slate-100 text-slate-800 font-bold shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    <i className="fa-solid fa-grip"></i>
                </button>
                <button 
                    onClick={() => setViewMode('list')}
                    className={`px-3 py-1.5 rounded transition-all ${viewMode === 'list' ? 'bg-slate-100 text-slate-800 font-bold shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    <i className="fa-solid fa-list"></i>
                </button>
            </div>

            <div className="text-sm text-slate-500 bg-white border border-slate-200 rounded-lg px-3 py-2 shadow-sm">
                Urutkan: 
                <select 
                    className="ml-2 bg-transparent outline-none text-slate-700 font-medium cursor-pointer"
                    value={sortConfig.key}
                    onChange={(e) => requestSort(e.target.value as keyof User)}
                >
                    <option value="name">Nama</option>
                    <option value="joinDate">Tanggal Bergabung</option>
                    <option value="baseSalary">Gaji Pokok</option>
                    <option value="division">Divisi</option>
                </select>
            </div>
            <button 
                onClick={handleAddUser}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 shadow-sm flex items-center gap-2 font-bold text-sm transition-colors"
            >
                <i className="fa-solid fa-user-plus"></i> Tambah
            </button>
        </div>
      </header>

      {/* Grid View */}
      {viewMode === 'grid' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedUsers.map(user => (
                <EmployeeCard 
                    key={user.id} 
                    user={user}
                    salarySummary={payrollSummaryMap[user.id]} 
                    onEdit={() => handleEdit(user)} 
                    onHistory={() => handleOpenHistory(user)} 
                />
            ))}
          </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
              <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-bold text-slate-500">
                      <tr>
                          <th className="px-6 py-4">Nama</th>
                          <th className="px-6 py-4">Divisi & Posisi</th>
                          <th className="px-6 py-4">Role (Akses)</th>
                          <th className="px-6 py-4">Bergabung</th>
                          <th className="px-6 py-4 text-right">Estimasi Net (Bulan Ini)</th>
                          <th className="px-6 py-4 text-center">Aksi</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                      {sortedUsers.map(user => {
                          const summary = payrollSummaryMap[user.id];
                          return (
                          <tr key={user.id} className="hover:bg-slate-50">
                              <td className="px-6 py-4">
                                  <div className="font-bold text-slate-800">{user.name}</div>
                                  <div className="text-xs text-slate-400">{user.email}</div>
                              </td>
                              <td className="px-6 py-4">
                                  <div className="text-slate-800">{user.division}</div>
                                  <div className="text-xs text-slate-500">{user.position}</div>
                              </td>
                              <td className="px-6 py-4">
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase ${getRoleBadge(user.role)}`}>
                                      {user.role}
                                  </span>
                              </td>
                              <td className="px-6 py-4 text-slate-600">
                                  {new Date(user.joinDate).toLocaleDateString('id-ID')}
                              </td>
                              <td className="px-6 py-4 text-right">
                                  {summary ? (
                                      <>
                                        <div className="font-bold text-emerald-600 font-mono">Rp {summary.net.toLocaleString('id-ID')}</div>
                                        <div className="text-[10px] text-slate-400">
                                            Gross: Rp {(summary.gross/1000000).toFixed(1)}jt | Pot: Rp {(summary.deduction/1000).toFixed(0)}rb
                                        </div>
                                      </>
                                  ) : (
                                      <span className="text-slate-400 italic">Menghitung...</span>
                                  )}
                              </td>
                              <td className="px-6 py-4 text-center">
                                  <div className="flex justify-center gap-2">
                                      <button onClick={() => handleEdit(user)} className="text-slate-400 hover:text-blue-600 p-2 rounded hover:bg-blue-50 transition-colors"><i className="fa-solid fa-pen-to-square"></i></button>
                                      <button onClick={() => handleOpenHistory(user)} className="text-slate-400 hover:text-blue-600 p-2 rounded hover:bg-blue-50 transition-colors"><i className="fa-solid fa-clock-rotate-left"></i></button>
                                  </div>
                              </td>
                          </tr>
                          );
                      })}
                  </tbody>
              </table>
          </div>
      )}

      {/* Edit/Create User Modal */}
      {isModalOpen && editingUser && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden animate-in flex flex-col max-h-[90vh]">
                  <div className="p-6 border-b bg-slate-50 flex justify-between items-center">
                      <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                          <div className="w-8 h-8 rounded bg-blue-100 text-blue-600 flex items-center justify-center"><i className="fa-solid fa-user-pen"></i></div>
                          {editingUser.id ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}
                      </h3>
                      <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600"><i className="fa-solid fa-xmark text-xl"></i></button>
                  </div>
                  <form onSubmit={handleSaveUser} className="p-8 overflow-y-auto custom-scrollbar">
                      
                      {/* Account Security Section */}
                      <div className="bg-purple-50 border border-purple-100 p-4 rounded-xl mb-6">
                          <h4 className="text-sm font-bold text-purple-800 mb-3 flex items-center gap-2">
                              <i className="fa-solid fa-shield-halved"></i> Keamanan Akun & Akses
                          </h4>
                          <div className="grid grid-cols-2 gap-6">
                              <div><label className={labelClass}>Email (Login ID)</label><input className={inputClass} value={editingUser.email} onChange={e=>setEditingUser({...editingUser, email: e.target.value})} required /></div>
                              <div>
                                  <label className={labelClass}>Role Sistem</label>
                                  <select className={inputClass} value={editingUser.role} onChange={e=>setEditingUser({...editingUser, role: e.target.value as Role})}>
                                      {Object.values(Role).map(r => <option key={r} value={r}>{r}</option>)}
                                  </select>
                                  <p className="text-[10px] text-purple-600 mt-1">Role menentukan level akses ke modul sistem.</p>
                              </div>
                          </div>
                      </div>

                      <div className="grid grid-cols-2 gap-6 mb-6">
                          <h4 className="col-span-2 text-sm font-bold text-blue-600 border-b border-blue-100 pb-2">Informasi Pribadi & Posisi</h4>
                          
                          <div className="col-span-2"><label className={labelClass}>Nama Lengkap</label><input className={inputClass} value={editingUser.name} onChange={e=>setEditingUser({...editingUser, name: e.target.value})} required /></div>
                          
                          <div>
                              <label className={labelClass}>Divisi</label>
                              <select className={inputClass} value={editingUser.division} onChange={e=>setEditingUser({...editingUser, division: e.target.value as Division})}>
                                  {Object.values(Division).map(d => <option key={d} value={d}>{d}</option>)}
                              </select>
                          </div>
                          <div>
                              <label className={labelClass}>Posisi/Jabatan</label>
                              <input className={inputClass} value={editingUser.position} onChange={e=>setEditingUser({...editingUser, position: e.target.value})} required />
                          </div>
                          <div>
                              <label className={labelClass}>Tanggal Bergabung</label>
                              <input type="date" className={inputClass} value={editingUser.joinDate ? new Date(editingUser.joinDate).toISOString().split('T')[0] : ''} onChange={e=>setEditingUser({...editingUser, joinDate: new Date(e.target.value).toISOString()})} />
                          </div>
                      </div>

                      <div className="grid grid-cols-2 gap-6 mb-6">
                          <h4 className="col-span-2 text-sm font-bold text-emerald-600 border-b border-emerald-100 pb-2">Informasi Gaji & Pajak</h4>
                          
                          <div className="col-span-2">
                              <label className={labelClass}>Gaji Pokok (Rp)</label>
                              <div className="relative">
                                  <input 
                                    type="number" 
                                    min="5067381"
                                    className={`${inputClass} pl-10 font-mono font-bold text-slate-700`} 
                                    value={editingUser.baseSalary} 
                                    onChange={e=>setEditingUser({...editingUser, baseSalary: Number(e.target.value)})} 
                                    required 
                                  />
                                  <span className="absolute left-3 top-2.5 text-slate-400 font-bold">Rp</span>
                              </div>
                              <p className="text-[10px] text-slate-400 mt-1">* Minimum UMR Jakarta 2024: Rp 5.067.381</p>
                          </div>

                          <div>
                              <label className={labelClass}>Status PTKP</label>
                              <select className={inputClass} value={editingUser.ptkpStatus} onChange={e=>setEditingUser({...editingUser, ptkpStatus: e.target.value as PTKPStatus})}>
                                  {Object.values(PTKPStatus).map(p => <option key={p} value={p}>{p}</option>)}
                              </select>
                          </div>
                          <div>
                              <label className={labelClass}>Metode Pajak</label>
                              <select className={inputClass} value={editingUser.taxMethod} onChange={e=>setEditingUser({...editingUser, taxMethod: e.target.value as TaxMethod})}>
                                  {Object.values(TaxMethod).map(m => <option key={m} value={m}>{m}</option>)}
                              </select>
                          </div>
                      </div>

                      {/* Document Management Section */}
                      <div className="col-span-2 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
                          <div className="flex justify-between items-center mb-3">
                              <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                                  <i className="fa-solid fa-file-contract text-blue-500"></i> Dokumen Pendukung
                              </label>
                              <button type="button" onClick={() => fileInputRef.current?.click()} className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700 flex items-center gap-2">
                                  {uploading ? <i className="fa-solid fa-circle-notch fa-spin"></i> : <i className="fa-solid fa-upload"></i>} Upload
                              </button>
                              <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} accept=".pdf,.jpg,.jpeg,.png" />
                          </div>
                          
                          <div className="space-y-2">
                              {(!editingUser.documents || editingUser.documents.length === 0) && (
                                  <p className="text-xs text-slate-400 italic text-center py-2">Belum ada dokumen diunggah.</p>
                              )}
                              {editingUser.documents?.map(doc => (
                                  <div key={doc.id} className="flex items-center justify-between bg-white p-3 rounded border border-slate-200 hover:shadow-sm transition-all">
                                      <div className="flex items-center gap-3">
                                          <div className={`w-8 h-8 flex items-center justify-center rounded ${doc.type === 'PDF' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                                              <i className={`fa-solid ${doc.type === 'PDF' ? 'fa-file-pdf' : 'fa-file-image'}`}></i>
                                          </div>
                                          <div>
                                              <p className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{doc.name}</p>
                                              <div className="flex items-center gap-2">
                                                  <span className="text-[10px] text-slate-400">{new Date(doc.uploadedAt).toLocaleDateString()}</span>
                                                  <span className={`text-[9px] px-1.5 py-0.5 rounded border font-bold uppercase ${
                                                      doc.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 
                                                      doc.status === 'REJECTED' ? 'bg-red-50 text-red-600 border-red-200' : 
                                                      'bg-amber-50 text-amber-600 border-amber-200'
                                                  }`}>
                                                      {doc.status}
                                                  </span>
                                              </div>
                                          </div>
                                      </div>
                                      <div className="flex items-center gap-1">
                                          {isAdmin && doc.status === 'PENDING' && (
                                              <>
                                                  <button 
                                                      type="button" 
                                                      onClick={() => handleApproveDoc(doc.id)}
                                                      className="w-7 h-7 flex items-center justify-center rounded bg-emerald-100 text-emerald-600 hover:bg-emerald-200 transition-colors"
                                                      title="Setujui Dokumen"
                                                  >
                                                      <i className="fa-solid fa-check"></i>
                                                  </button>
                                                  <button 
                                                      type="button" 
                                                      onClick={() => handleRejectDoc(doc.id)}
                                                      className="w-7 h-7 flex items-center justify-center rounded bg-red-100 text-red-600 hover:bg-red-200 transition-colors"
                                                      title="Tolak Dokumen"
                                                  >
                                                      <i className="fa-solid fa-xmark"></i>
                                                  </button>
                                              </>
                                          )}
                                          {/* View Button (Simulated) */}
                                          <button 
                                              type="button"
                                              className="text-slate-400 hover:text-blue-600 p-1.5"
                                              title="Lihat File"
                                              onClick={() => alert("Fitur preview file akan membuka file base64 di tab baru.")} 
                                          >
                                              <i className="fa-solid fa-eye"></i>
                                          </button>
                                          <button 
                                              type="button" 
                                              onClick={() => handleDeleteDoc(doc.id)} 
                                              className="text-slate-400 hover:text-red-600 p-1.5"
                                              title="Hapus"
                                          >
                                              <i className="fa-solid fa-trash"></i>
                                          </button>
                                      </div>
                                  </div>
                              ))}
                          </div>
                      </div>

                      <div className="grid grid-cols-2 gap-6 mb-6">
                          <h4 className="col-span-2 text-sm font-bold text-indigo-600 border-b border-indigo-100 pb-2">Informasi Rekening Bank</h4>
                          
                          <div>
                              <label className={labelClass}>Nama Bank</label>
                              <input 
                                className={inputClass} 
                                value={editingUser.bankName || ''} 
                                onChange={e=>setEditingUser({...editingUser, bankName: e.target.value})} 
                                placeholder="Contoh: BCA, MANDIRI"
                              />
                          </div>
                          <div>
                              <label className={labelClass}>Nomor Rekening</label>
                              <input 
                                className={inputClass} 
                                value={editingUser.bankAccount || ''} 
                                onChange={e=>setEditingUser({...editingUser, bankAccount: e.target.value})} 
                                placeholder="Nomor rekening..."
                              />
                          </div>
                      </div>

                      {/* Allowances Section */}
                      <div className="border border-slate-200 rounded-xl p-4 bg-slate-50">
                          <label className="block text-xs font-bold text-slate-500 mb-3 uppercase tracking-wide">Tunjangan Tetap</label>
                          <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
                              {allowanceTemplates && allowanceTemplates.length > 0 ? (
                                allowanceTemplates.map(t => {
                                  const isSelected = editingUser.fixedAllowances?.some(a => a.name === t.name);
                                  return (
                                      <label key={t.id} className={`flex items-center justify-between p-2.5 bg-white border rounded-lg cursor-pointer transition-all ${isSelected ? 'border-blue-500 shadow-sm ring-1 ring-blue-500' : 'border-slate-200 hover:border-blue-300'}`}>
                                          <div className="flex items-center gap-3">
                                              <input 
                                                type="checkbox" 
                                                checked={isSelected} 
                                                onChange={() => toggleAllowance(t)}
                                                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
                                              />
                                              <span className="text-sm font-medium text-slate-700">{t.name}</span>
                                          </div>
                                          <span className="text-xs font-mono font-bold text-slate-600">Rp {t.amount.toLocaleString('id-ID')}</span>
                                      </label>
                                  );
                                })
                              ) : (
                                <p className="text-xs text-slate-400 italic text-center">Belum ada template tunjangan. Tambahkan di Pengaturan.</p>
                              )}
                          </div>
                      </div>

                      <div className="mt-8 flex justify-end pt-4 border-t border-slate-100">
                          <button type="button" onClick={() => setIsModalOpen(false)} className="mr-4 text-slate-500 hover:text-slate-800 font-bold text-sm">Batal</button>
                          <button type="submit" className="bg-blue-600 text-white py-2.5 px-6 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/30 transform hover:-translate-y-0.5">
                              {editingUser.id ? 'Simpan Perubahan' : 'Daftarkan Pengguna'}
                          </button>
                      </div>
                  </form>
              </div>
          </div>
      )}

      {/* Salary History Modal */}
      {isHistoryOpen && selectedUserHistory && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
             <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in flex flex-col max-h-[80vh]">
                <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
                      <h3 className="font-bold text-slate-800">Riwayat Gaji & Posisi: {selectedUserHistory.name}</h3>
                      <button onClick={() => setIsHistoryOpen(false)}><i className="fa-solid fa-xmark text-slate-400 hover:text-slate-600"></i></button>
                </div>
                
                <div className="p-6 overflow-y-auto flex-1">
                    {/* Financial Summary Cards */}
                    <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                            <span className="text-xs text-slate-500 uppercase font-bold block mb-1">Gaji Saat Ini</span>
                            <p className="text-lg font-mono font-bold text-slate-700">
                                Rp {selectedUserHistory.baseSalary.toLocaleString('id-ID')}
                            </p>
                        </div>
                        <div className="bg-amber-50 p-4 rounded-xl border border-amber-100">
                            <span className="text-xs text-amber-600 uppercase font-bold block mb-1">Total Potongan Pinjaman</span>
                            <p className="text-lg font-mono font-bold text-amber-700">
                                Rp {totalLoanDeductions.toLocaleString('id-ID')}
                            </p>
                            <span className="text-[10px] text-amber-500 block mt-1">Akumulasi dari payroll tertutup</span>
                        </div>
                    </div>

                    {/* Add Form */}
                    <form onSubmit={handleAddHistory} className="bg-blue-50 p-4 rounded-xl border border-blue-100 mb-6">
                        <h4 className="text-sm font-bold text-blue-900 mb-3">Catat Perubahan Baru</h4>
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className={labelClass}>Tanggal</label><input type="date" className={inputClass} value={newHistory.date} onChange={e=>setNewHistory({...newHistory, date: e.target.value})} required /></div>
                            <div>
                                <label className={labelClass}>Aksi</label>
                                <select className={inputClass} value={newHistory.action} onChange={e=>setNewHistory({...newHistory, action: e.target.value as any})}>
                                    <option value="INCREMENT">Kenaikan Gaji</option>
                                    <option value="PROMOTION">Promosi</option>
                                    <option value="DEMOTION">Demosi</option>
                                    <option value="ADJUSTMENT">Penyesuaian</option>
                                </select>
                            </div>
                            <div><label className={labelClass}>Gaji Baru (Rp)</label><input type="number" className={inputClass} value={newHistory.newSalary} onChange={e=>setNewHistory({...newHistory, newSalary: Number(e.target.value)})} required /></div>
                            <div><label className={labelClass}>Catatan</label><input type="text" className={inputClass} value={newHistory.notes} onChange={e=>setNewHistory({...newHistory, notes: e.target.value})} /></div>
                        </div>
                        <button type="submit" className="mt-3 w-full bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors">Simpan & Update Gaji</button>
                    </form>

                    {/* History List */}
                    <div className="space-y-3 relative border-l-2 border-slate-200 ml-3 pl-6 py-2">
                        {selectedUserHistory.salaryHistory.length === 0 && <p className="text-slate-400 italic text-sm -ml-6 pl-2">Belum ada riwayat.</p>}
                        {selectedUserHistory.salaryHistory.map(h => (
                            <div key={h.id} className="relative mb-6 last:mb-0">
                                <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-white border-2 border-blue-500"></div>
                                <div className="flex justify-between items-start p-3 border border-slate-100 rounded-lg hover:bg-slate-50 transition-colors bg-white shadow-sm">
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="font-bold text-slate-800 text-sm">{h.action}</span>
                                            <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-500">{new Date(h.date).toLocaleDateString('id-ID')}</span>
                                        </div>
                                        <p className="text-xs text-slate-500 italic">"{h.notes}"</p>
                                    </div>
                                    <div className="text-right">
                                        <div className="font-bold text-emerald-600 text-sm">Rp {h.newSalary.toLocaleString('id-ID')}</div>
                                        <div className="text-[10px] text-slate-400 line-through">Rp {h.previousSalary.toLocaleString('id-ID')}</div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
             </div>
          </div>
      )}
    </div>
  );
};

export default UsersPage;