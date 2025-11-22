
import React, { useState } from 'react';
import { useStore } from '../../services/store';
import { Role, OvertimeRequest } from '../../types';
import { calculateOvertime } from '../../services/finance';

const OvertimePage = () => {
  const { currentUser, overtimeRequests, requestOvertime, approveOvertime, rejectOvertime, company, users } = useStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Form State
  const [formData, setFormData] = useState({
      date: new Date().toISOString().split('T')[0],
      duration: 1,
      reason: ''
  });

  if (!currentUser) return null;
  const isAdmin = currentUser.role === Role.ADMIN || currentUser.role === Role.SUPERADMIN;

  // Filter Data
  const displayedRequests = isAdmin 
    ? overtimeRequests 
    : overtimeRequests.filter(r => r.employeeId === currentUser.id);

  // Sorting
  displayedRequests.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      requestOvertime(formData);
      setIsModalOpen(false);
      setFormData({ date: new Date().toISOString().split('T')[0], duration: 1, reason: '' });
  };

  // Helper to estimate cost (Nominal)
  const estimateNominal = (req: OvertimeRequest) => {
      const user = users.find(u => u.id === req.employeeId);
      if (!user) return 0;
      // Use finance service logic
      const fixedAllowance = user.fixedAllowances?.reduce((sum, c) => sum + c.amount, 0) || 0;
      return calculateOvertime(user.baseSalary, fixedAllowance, req.duration, company);
  };

  const getStatusBadge = (status: string) => {
      switch(status) {
          case 'APPROVED': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
          case 'REJECTED': return 'bg-red-100 text-red-700 border-red-200';
          default: return 'bg-amber-100 text-amber-700 border-amber-200 animate-pulse';
      }
  };

  return (
    <div className="space-y-6 animate-in">
      <header className="flex justify-between items-center">
        <div>
            <h1 className="text-2xl font-bold text-slate-800">Pengajuan Lembur</h1>
            <p className="text-slate-500">Kelola permintaan jam lembur dan kalkulasi otomatis</p>
        </div>
        {!isAdmin && (
            <button 
                onClick={() => setIsModalOpen(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg shadow-sm hover:bg-blue-700 font-bold text-sm flex items-center gap-2"
            >
                <i className="fa-solid fa-stopwatch"></i> Ajukan Lembur
            </button>
        )}
      </header>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Menunggu Persetujuan</p>
                  <p className="text-2xl font-bold text-amber-600">{displayedRequests.filter(r => r.status === 'PENDING').length}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center"><i className="fa-solid fa-clock"></i></div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Disetujui Bulan Ini</p>
                  <p className="text-2xl font-bold text-emerald-600">
                      {displayedRequests.filter(r => r.status === 'APPROVED' && r.date.startsWith(new Date().toISOString().slice(0,7))).reduce((acc, r) => acc + r.duration, 0)} <span className="text-sm text-slate-400 font-normal">Jam</span>
                  </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center"><i className="fa-solid fa-check-circle"></i></div>
          </div>
      </div>

      {/* List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-bold text-slate-500">
                  <tr>
                      <th className="px-6 py-4">Tanggal</th>
                      {isAdmin && <th className="px-6 py-4">Karyawan</th>}
                      <th className="px-6 py-4 text-center">Durasi</th>
                      <th className="px-6 py-4 text-right">Estimasi Nominal</th>
                      <th className="px-6 py-4">Alasan</th>
                      <th className="px-6 py-4 text-center">Status</th>
                      {isAdmin && <th className="px-6 py-4 text-center">Aksi</th>}
                  </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                  {displayedRequests.length === 0 ? (
                      <tr><td colSpan={7} className="p-8 text-center text-slate-400 italic">Belum ada pengajuan lembur.</td></tr>
                  ) : (
                      displayedRequests.map(req => (
                          <tr key={req.id} className="hover:bg-slate-50">
                              <td className="px-6 py-4 font-medium text-slate-700">
                                  {new Date(req.date).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'long' })}
                              </td>
                              {isAdmin && (
                                  <td className="px-6 py-4">
                                      <div className="font-bold text-slate-800">{users.find(u => u.id === req.employeeId)?.name}</div>
                                      <div className="text-xs text-slate-400">{users.find(u => u.id === req.employeeId)?.division}</div>
                                  </td>
                              )}
                              <td className="px-6 py-4 text-center">
                                  <span className="bg-blue-50 text-blue-700 font-bold px-2 py-1 rounded border border-blue-100">{req.duration} Jam</span>
                              </td>
                              <td className="px-6 py-4 text-right font-mono text-slate-600">
                                  Rp {estimateNominal(req).toLocaleString('id-ID')}
                              </td>
                              <td className="px-6 py-4 text-slate-600 max-w-xs truncate" title={req.reason}>
                                  {req.reason}
                              </td>
                              <td className="px-6 py-4 text-center">
                                  <span className={`text-[10px] font-bold px-2 py-1 rounded-full border ${getStatusBadge(req.status)}`}>
                                      {req.status}
                                  </span>
                              </td>
                              {isAdmin && (
                                  <td className="px-6 py-4 text-center">
                                      {req.status === 'PENDING' && (
                                          <div className="flex justify-center gap-2">
                                              <button 
                                                  onClick={() => approveOvertime(req.id)}
                                                  className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 hover:bg-emerald-200 flex items-center justify-center transition-colors"
                                                  title="Setujui"
                                              >
                                                  <i className="fa-solid fa-check"></i>
                                              </button>
                                              <button 
                                                  onClick={() => rejectOvertime(req.id)}
                                                  className="w-8 h-8 rounded-full bg-red-100 text-red-600 hover:bg-red-200 flex items-center justify-center transition-colors"
                                                  title="Tolak"
                                              >
                                                  <i className="fa-solid fa-xmark"></i>
                                              </button>
                                          </div>
                                      )}
                                  </td>
                              )}
                          </tr>
                      ))
                  )}
              </tbody>
          </table>
      </div>

      {/* Request Modal */}
      {isModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
              <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95">
                  <div className="p-5 border-b bg-slate-50 flex justify-between items-center">
                      <h3 className="font-bold text-slate-800">Form Pengajuan Lembur</h3>
                      <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600"><i className="fa-solid fa-xmark"></i></button>
                  </div>
                  <form onSubmit={handleSubmit} className="p-6 space-y-4">
                      <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tanggal Lembur</label>
                          <input 
                              type="date" 
                              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                              value={formData.date}
                              onChange={e => setFormData({...formData, date: e.target.value})}
                              required
                          />
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Durasi (Jam)</label>
                          <input 
                              type="number" 
                              min="1"
                              max="24"
                              step="0.5"
                              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                              value={formData.duration}
                              onChange={e => setFormData({...formData, duration: Number(e.target.value)})}
                              required
                          />
                          <p className="text-[10px] text-slate-400 mt-1">* Nominal akan dihitung otomatis berdasarkan gaji pokok.</p>
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Alasan / Pekerjaan</label>
                          <textarea 
                              rows={3}
                              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                              value={formData.reason}
                              onChange={e => setFormData({...formData, reason: e.target.value})}
                              placeholder="Contoh: Maintenance server darurat..."
                              required
                          ></textarea>
                      </div>
                      <button type="submit" className="w-full bg-blue-600 text-white py-2.5 rounded-xl font-bold hover:bg-blue-700 shadow-lg transition-all">
                          Kirim Pengajuan
                      </button>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
};

export default OvertimePage;
