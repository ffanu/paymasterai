import React, { useState, useMemo } from 'react';
import { useStore } from '../../services/store';
import { Role, User, Division, PTKPStatus, SalaryHistory, SalaryComponent } from '../../types';

const UsersPage = () => {
  const { users, currentUser, allowanceTemplates, updateUserDetails, addSalaryHistory } = useStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<Partial<User>>({});
  const [selectedUserHistory, setSelectedUserHistory] = useState<User | null>(null);

  // Sorting State
  const [sortConfig, setSortConfig] = useState<{ key: keyof User, direction: 'asc' | 'desc' }>({ key: 'name', direction: 'asc' });

  // State for new history record
  const [newHistory, setNewHistory] = useState<Partial<SalaryHistory>>({ action: 'INCREMENT', notes: '' });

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

  const requestSort = (key: keyof User) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const SortIcon = ({ column }: { column: keyof User }) => {
      if (sortConfig.key !== column) return <i className="fa-solid fa-sort text-slate-300 ml-1.5 text-[10px]"></i>;
      return <i className={`fa-solid fa-sort-${sortConfig.direction === 'asc' ? 'up' : 'down'} text-blue-600 ml-1.5 text-[10px]`}></i>;
  };

  if (!currentUser || (currentUser.role !== Role.SUPERADMIN && currentUser.role !== Role.ADMIN)) {
    return <div className="p-8 text-center">Akses Ditolak.</div>;
  }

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
        updateUserDetails(editingUser.id, editingUser);
        setIsModalOpen(false);
    }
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
          
          // Update history AND base salary
          addSalaryHistory(selectedUserHistory.id, record);
          updateUserDetails(selectedUserHistory.id, { baseSalary: newHistory.newSalary });
          
          setSelectedUserHistory(null);
          setIsHistoryOpen(false);
      }
  };

  const toggleAllowance = (template: SalaryComponent) => {
    if (!editingUser.fixedAllowances) editingUser.fixedAllowances = [];
    
    const exists = editingUser.fixedAllowances.some(a => a.name === template.name); // Simple check by name to avoid ID collision
    
    let newAllowances;
    if (exists) {
        newAllowances = editingUser.fixedAllowances.filter(a => a.name !== template.name);
    } else {
        // Add as a new component (copy values from template)
        newAllowances = [...editingUser.fixedAllowances, { ...template, id: `ua-${Date.now()}` }];
    }
    setEditingUser({ ...editingUser, fixedAllowances: newAllowances });
  };

  return (
    <div className="space-y-6 animate-in">
      <header>
        <h1 className="text-2xl font-bold text-slate-800">Manajemen Karyawan</h1>
        <p className="text-slate-500">Kelola data diri, divisi, gaji, dan riwayat karir</p>
      </header>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500">
            <tr>
              <th className="px-6 py-4 cursor-pointer hover:bg-slate-100 transition-colors select-none" onClick={() => requestSort('name')}>
                Nama & Divisi <SortIcon column="name" />
              </th>
              <th className="px-6 py-4 cursor-pointer hover:bg-slate-100 transition-colors select-none" onClick={() => requestSort('role')}>
                Role <SortIcon column="role" />
              </th>
              <th className="px-6 py-4 cursor-pointer hover:bg-slate-100 transition-colors select-none" onClick={() => requestSort('ptkpStatus')}>
                Status PTKP <SortIcon column="ptkpStatus" />
              </th>
              <th className="px-6 py-4 text-right cursor-pointer hover:bg-slate-100 transition-colors select-none" onClick={() => requestSort('baseSalary')}>
                Gaji Pokok <SortIcon column="baseSalary" />
              </th>
              <th className="px-6 py-4 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sortedUsers.map(user => (
                <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-bold text-slate-800">{user.name}</div>
                    <div className="text-xs text-slate-500">{user.division} • {user.position}</div>
                  </td>
                  <td className="px-6 py-4"><span className="bg-slate-100 px-2 py-1 rounded text-xs font-bold text-slate-600">{user.role}</span></td>
                  <td className="px-6 py-4">
                    <span className="bg-blue-50 text-blue-700 border border-blue-100 px-2 py-1 rounded text-xs font-mono font-bold">
                        {user.ptkpStatus}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-slate-700">Rp {user.baseSalary.toLocaleString('id-ID')}</td>
                  <td className="px-6 py-4 text-center flex justify-center gap-2">
                    <button onClick={() => handleEdit(user)} className="text-blue-600 hover:bg-blue-50 p-2 rounded transition-colors"><i className="fa-solid fa-pen-to-square"></i></button>
                    <button onClick={() => handleOpenHistory(user)} className="text-emerald-600 hover:bg-emerald-50 p-2 rounded transition-colors" title="Riwayat Gaji"><i className="fa-solid fa-clock-rotate-left"></i></button>
                  </td>
                </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit User Modal */}
      {isModalOpen && editingUser && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in flex flex-col max-h-[90vh]">
                  <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
                      <h3 className="font-bold text-slate-800">Edit Karyawan</h3>
                      <button onClick={() => setIsModalOpen(false)}><i className="fa-solid fa-xmark text-slate-400 hover:text-slate-600"></i></button>
                  </div>
                  <form onSubmit={handleSaveUser} className="p-6 space-y-4 overflow-y-auto">
                      <div className="grid grid-cols-2 gap-4">
                          <div><label className="block text-xs font-bold text-slate-500 mb-1">Nama</label><input className="input-field border border-slate-300 w-full p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none" value={editingUser.name} onChange={e=>setEditingUser({...editingUser, name: e.target.value})} /></div>
                          <div><label className="block text-xs font-bold text-slate-500 mb-1">Email</label><input className="input-field border border-slate-300 w-full p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none" value={editingUser.email} onChange={e=>setEditingUser({...editingUser, email: e.target.value})} /></div>
                          
                          <div>
                              <label className="block text-xs font-bold text-slate-500 mb-1">Divisi</label>
                              <select className="input-field border border-slate-300 w-full p-2 rounded bg-white focus:ring-2 focus:ring-blue-500 outline-none" value={editingUser.division} onChange={e=>setEditingUser({...editingUser, division: e.target.value as Division})}>
                                  {Object.values(Division).map(d => <option key={d} value={d}>{d}</option>)}
                              </select>
                          </div>
                          <div>
                              <label className="block text-xs font-bold text-slate-500 mb-1">PTKP</label>
                              <select className="input-field border border-slate-300 w-full p-2 rounded bg-white focus:ring-2 focus:ring-blue-500 outline-none" value={editingUser.ptkpStatus} onChange={e=>setEditingUser({...editingUser, ptkpStatus: e.target.value as PTKPStatus})}>
                                  {Object.values(PTKPStatus).map(p => <option key={p} value={p}>{p}</option>)}
                              </select>
                          </div>
                          <div>
                              <label className="block text-xs font-bold text-slate-500 mb-1">Posisi</label>
                              <input className="input-field border border-slate-300 w-full p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none" value={editingUser.position} onChange={e=>setEditingUser({...editingUser, position: e.target.value})} />
                          </div>
                          <div>
                              <label className="block text-xs font-bold text-slate-500 mb-1">Role</label>
                              <select className="input-field border border-slate-300 w-full p-2 rounded bg-white focus:ring-2 focus:ring-blue-500 outline-none" value={editingUser.role} onChange={e=>setEditingUser({...editingUser, role: e.target.value as Role})}>
                                  {Object.values(Role).map(r => <option key={r} value={r}>{r}</option>)}
                              </select>
                          </div>
                      </div>

                      {/* Allowances Section */}
                      <div className="border-t border-slate-100 pt-4">
                          <label className="block text-xs font-bold text-slate-500 mb-2">Tunjangan Tetap (Dari Template)</label>
                          <div className="space-y-2 max-h-40 overflow-y-auto p-2 border border-slate-200 rounded bg-slate-50 custom-scrollbar">
                              {allowanceTemplates.map(t => {
                                  const isSelected = editingUser.fixedAllowances?.some(a => a.name === t.name);
                                  return (
                                      <label key={t.id} className={`flex items-center justify-between p-2 bg-white border rounded cursor-pointer transition-all ${isSelected ? 'border-blue-400 ring-1 ring-blue-400' : 'border-slate-200 hover:border-blue-300'}`}>
                                          <div className="flex items-center gap-2">
                                              <input 
                                                type="checkbox" 
                                                checked={isSelected} 
                                                onChange={() => toggleAllowance(t)}
                                                className="rounded text-blue-600 focus:ring-blue-500 border-slate-300"
                                              />
                                              <span className="text-sm text-slate-700">{t.name}</span>
                                          </div>
                                          <span className="text-xs font-mono font-bold text-slate-600">Rp {t.amount.toLocaleString('id-ID')}</span>
                                      </label>
                                  );
                              })}
                              {allowanceTemplates.length === 0 && <p className="text-xs text-slate-400 italic text-center">Belum ada template tunjangan. Tambahkan di Pengaturan.</p>}
                          </div>
                      </div>

                      <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded-lg font-bold hover:bg-blue-700 transition-colors">Simpan</button>
                  </form>
              </div>
          </div>
      )}

      {/* Salary History Modal */}
      {isHistoryOpen && selectedUserHistory && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
             <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in flex flex-col max-h-[80vh]">
                <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
                      <h3 className="font-bold text-slate-800">Riwayat Gaji & Posisi: {selectedUserHistory.name}</h3>
                      <button onClick={() => setIsHistoryOpen(false)}><i className="fa-solid fa-xmark text-slate-400 hover:text-slate-600"></i></button>
                </div>
                <div className="p-6 overflow-y-auto flex-1">
                    {/* Add Form */}
                    <form onSubmit={handleAddHistory} className="bg-blue-50 p-4 rounded-xl border border-blue-100 mb-6">
                        <h4 className="text-sm font-bold text-blue-900 mb-3">Catat Perubahan Baru</h4>
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className="block text-xs font-bold text-slate-500 mb-1">Tanggal</label><input type="date" className="input-field border border-slate-300 w-full p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none" value={newHistory.date} onChange={e=>setNewHistory({...newHistory, date: e.target.value})} required /></div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 mb-1">Aksi</label>
                                <select className="input-field border border-slate-300 w-full p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none" value={newHistory.action} onChange={e=>setNewHistory({...newHistory, action: e.target.value as any})}>
                                    <option value="INCREMENT">Kenaikan Gaji</option>
                                    <option value="PROMOTION">Promosi</option>
                                    <option value="DEMOTION">Demosi</option>
                                    <option value="ADJUSTMENT">Penyesuaian</option>
                                </select>
                            </div>
                            <div><label className="block text-xs font-bold text-slate-500 mb-1">Gaji Baru (Rp)</label><input type="number" className="input-field border border-slate-300 w-full p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none" value={newHistory.newSalary} onChange={e=>setNewHistory({...newHistory, newSalary: Number(e.target.value)})} required /></div>
                            <div><label className="block text-xs font-bold text-slate-500 mb-1">Catatan</label><input type="text" className="input-field border border-slate-300 w-full p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none" value={newHistory.notes} onChange={e=>setNewHistory({...newHistory, notes: e.target.value})} /></div>
                        </div>
                        <button type="submit" className="mt-3 bg-blue-600 text-white px-4 py-2 rounded text-sm font-bold hover:bg-blue-700 transition-colors">Simpan & Update Gaji</button>
                    </form>

                    {/* History List */}
                    <div className="space-y-3">
                        {selectedUserHistory.salaryHistory.length === 0 && <p className="text-center text-slate-400 italic">Belum ada riwayat.</p>}
                        {selectedUserHistory.salaryHistory.map(h => (
                            <div key={h.id} className="flex justify-between items-center p-3 border border-slate-100 rounded hover:bg-slate-50 transition-colors">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-slate-700">{h.action}</span>
                                        <span className="text-xs text-slate-500">{new Date(h.date).toLocaleDateString('id-ID')}</span>
                                    </div>
                                    <p className="text-xs text-slate-400">{h.notes}</p>
                                </div>
                                <div className="text-right">
                                    <div className="font-bold text-emerald-600">Rp {h.newSalary.toLocaleString('id-ID')}</div>
                                    <div className="text-xs text-slate-400 line-through">Rp {h.previousSalary.toLocaleString('id-ID')}</div>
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