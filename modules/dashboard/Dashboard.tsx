import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../../services/store';
import { Role, Notification } from '../../types';

const StatCard = ({ title, value, icon, color, subtext }: any) => (
  <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between hover:shadow-md transition-all group">
    <div>
      <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
      <h3 className="text-2xl font-bold text-slate-800 group-hover:text-blue-600 transition-colors">{value}</h3>
      {subtext && <p className="text-xs text-slate-400 mt-1">{subtext}</p>}
    </div>
    <div className={`w-12 h-12 rounded-xl ${color} flex items-center justify-center text-xl shadow-sm`}>
      <i className={icon}></i>
    </div>
  </div>
);

const PayrollGraph = ({ payrolls, currentUser }: { payrolls: any[], currentUser: any }) => {
    const isAdmin = currentUser.role === Role.ADMIN || currentUser.role === Role.SUPERADMIN;
    
    // Get last 6 months
    const data = payrolls
        .filter(p => p.isClosed)
        .slice(-6)
        .map(p => {
            const value = isAdmin 
                ? p.slips.reduce((acc: number, s: any) => acc + s.finalSalary, 0)
                : p.slips.find((s: any) => s.employeeId === currentUser.id)?.finalSalary || 0;
            return { month: p.month, value };
        });

    const maxVal = Math.max(...data.map(d => d.value), 1000000); // Avoid div by zero

    return (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-full flex flex-col">
            <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
                <i className="fa-solid fa-chart-column text-blue-500"></i>
                {isAdmin ? 'Tren Pembayaran Bulanan' : 'Riwayat Pendapatan Saya'}
            </h3>
            
            {data.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-slate-400 text-sm italic">
                    Belum ada data penggajian yang ditutup.
                </div>
            ) : (
                <div className="flex items-end justify-between gap-2 flex-1 h-40 mt-auto">
                    {data.map((d, i) => (
                        <div key={i} className="flex flex-col items-center gap-2 flex-1 group relative">
                            {/* Tooltip */}
                            <div className="absolute -top-8 bg-slate-800 text-white text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                                Rp {d.value.toLocaleString('id-ID')}
                            </div>
                            {/* Bar */}
                            <div 
                                className={`w-full max-w-[40px] rounded-t-md transition-all duration-500 ${isAdmin ? 'bg-blue-500 hover:bg-blue-600' : 'bg-emerald-500 hover:bg-emerald-600'}`}
                                style={{ height: `${(d.value / maxVal) * 100}%`, minHeight: '4px' }}
                            ></div>
                            {/* Label */}
                            <span className="text-[10px] font-medium text-slate-500 uppercase">{new Date(d.month + '-01').toLocaleString('id-ID', { month: 'short' })}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const RecentPayslips = ({ payrolls, currentUser }: { payrolls: any[], currentUser: any }) => {
    const history = payrolls
        .filter(p => p.isClosed)
        .sort((a, b) => b.month.localeCompare(a.month))
        .map(p => {
            const slip = p.slips.find((s: any) => s.employeeId === currentUser.id);
            return slip ? { month: p.month, amount: slip.finalSalary } : null;
        })
        .filter((item): item is { month: string, amount: number } => item !== null)
        .slice(0, 3);

    if (history.length === 0) return null;

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800 text-sm">Riwayat Gaji Terakhir</h3>
                <span className="text-[10px] text-slate-500 bg-slate-100 px-2 py-1 rounded-full font-medium">3 Bulan</span>
            </div>
            <div className="space-y-3">
                {history.map((h, idx) => (
                    <div key={idx} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg border border-slate-100 hover:bg-blue-50 hover:border-blue-100 transition-all group">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 text-xs group-hover:scale-110 transition-transform shadow-sm">
                                <i className="fa-solid fa-receipt"></i>
                            </div>
                            <div>
                                <p className="text-sm font-bold text-slate-700">
                                    {new Date(h.month + '-01').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
                                </p>
                                <p className="text-[10px] text-slate-400">Gaji Bersih</p>
                            </div>
                        </div>
                        <span className="text-emerald-600 font-bold font-mono text-sm">
                            Rp {h.amount.toLocaleString('id-ID', { maximumFractionDigits: 0 })}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
};

const DashboardSkeleton = () => (
  <div className="space-y-8 animate-pulse pb-10">
    {/* Header */}
    <div className="flex justify-between items-center">
      <div>
        <div className="h-8 bg-slate-200 rounded-lg w-48 mb-2"></div>
        <div className="h-4 bg-slate-200 rounded-lg w-32"></div>
      </div>
      <div className="w-10 h-10 bg-slate-200 rounded-full"></div>
    </div>

    {/* Stats Row */}
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex justify-between items-center h-32">
          <div className="space-y-3 w-full">
            <div className="h-4 bg-slate-200 rounded w-24"></div>
            <div className="h-8 bg-slate-200 rounded w-16"></div>
          </div>
          <div className="w-12 h-12 bg-slate-200 rounded-xl"></div>
        </div>
      ))}
    </div>

    {/* Main Grid */}
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Graph Skeleton */}
      <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-6 h-80 flex flex-col">
        <div className="h-6 bg-slate-200 rounded w-48 mb-8"></div>
        <div className="flex-1 flex items-end justify-between gap-4 px-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="w-full bg-slate-200 rounded-t-md" style={{ height: `${Math.random() * 60 + 20}%` }}></div>
          ))}
        </div>
      </div>
      
      {/* Alerts Skeleton */}
      <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-slate-200 p-6 h-80 flex flex-col">
        <div className="flex justify-between items-center mb-6">
          <div className="h-5 bg-slate-200 rounded w-32"></div>
          <div className="h-5 bg-slate-200 rounded-full w-8"></div>
        </div>
        <div className="space-y-4 flex-1 overflow-hidden">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-3 rounded-lg border border-slate-100 bg-slate-50 h-20"></div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

const Dashboard = () => {
  const { currentUser, payrolls, loans, users, notifications, markAllNotificationsAsRead, auditLogs, attendance } = useStore();
  const [showNotif, setShowNotif] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
            setShowNotif(false);
        }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  if (isLoading) return <DashboardSkeleton />;

  if (!currentUser) return null;
  const isAdmin = currentUser.role === Role.ADMIN || currentUser.role === Role.SUPERADMIN;
  const currentMonth = new Date().toISOString().slice(0, 7);

  // --- ALERTS LOGIC ---
  const alerts = [];
  
  if (isAdmin) {
    // Pending Loans
    const pendingLoans = loans.filter(l => l.status === 'PENDING').length;
    if (pendingLoans > 0) {
        alerts.push({
            type: 'warning',
            title: 'Pinjaman Menunggu Persetujuan',
            msg: `${pendingLoans} permintaan pinjaman memerlukan perhatian Anda.`,
            link: '/loans',
            icon: 'fa-hand-holding-dollar'
        });
    }
    // Payroll Status
    const isPayrollClosed = payrolls.some(p => p.month === currentMonth && p.isClosed);
    if (!isPayrollClosed) {
        alerts.push({
            type: 'info',
            title: 'Penggajian Terbuka',
            msg: `Penggajian untuk ${new Date().toLocaleString('id-ID', { month: 'long' })} belum ditutup.`,
            link: '/payroll',
            icon: 'fa-file-invoice-dollar'
        });
    }
    // High Absenteeism
    const highAbsenceCount = attendance.filter(a => a.month === currentMonth && a.absentDays > 3).length;
    if (highAbsenceCount > 0) {
         alerts.push({
            type: 'danger',
            title: 'Tingkat Absensi Tinggi',
            msg: `${highAbsenceCount} karyawan memiliki >3 hari absen bulan ini.`,
            link: '/attendance',
            icon: 'fa-user-clock'
        });
    }
    
    // Pending Documents
    const pendingDocs = users.reduce((acc, u) => acc + (u.documents?.filter(d => d.status === 'PENDING').length || 0), 0);
    if (pendingDocs > 0) {
        alerts.push({
            type: 'warning',
            title: 'Verifikasi Dokumen',
            msg: `${pendingDocs} dokumen karyawan menunggu persetujuan admin.`,
            link: '/users',
            icon: 'fa-file-contract'
        });
    }

  } else {
      // Employee Logic
      const myAttendance = attendance.find(a => a.employeeId === currentUser.id && a.month === currentMonth);
      if (myAttendance && myAttendance.absentDays > 2) {
          alerts.push({
              type: 'danger',
              title: 'Peringatan Absensi',
              msg: `Anda memiliki ${myAttendance.absentDays} hari absen tercatat bulan ini.`,
              link: null,
              icon: 'fa-triangle-exclamation'
          });
      }
  }

  // --- DATA PREP ---
  const myNotifs = notifications.filter(n => n.userId === currentUser.id && !n.isRead);
  const activeLoans = loans.filter(l => l.remainingAmount > 0).length;
  const myOutstanding = loans.filter(l => l.employeeId === currentUser.id).reduce((acc, l) => acc + l.remainingAmount, 0);
  
  const lastPayroll = payrolls[payrolls.length - 1];
  const lastMonth = lastPayroll ? new Date(lastPayroll.month + '-01').toLocaleString('id-ID', { month: 'long', year: 'numeric' }) : 'N/A';
  
  // Filter logs
  const relevantLogs = auditLogs
    .filter(log => isAdmin ? true : log.userId === currentUser.id)
    .slice(0, 6);

  const getLogIcon = (action: string) => {
      if (action.includes('LOGIN')) return 'fa-right-to-bracket text-blue-500 bg-blue-50';
      if (action.includes('LOAN')) return 'fa-coins text-amber-500 bg-amber-50';
      if (action.includes('PAYROLL')) return 'fa-file-invoice-dollar text-emerald-500 bg-emerald-50';
      if (action.includes('ROLE')) return 'fa-user-shield text-purple-500 bg-purple-50';
      return 'fa-circle-info text-slate-400 bg-slate-50';
  };

  const getNotifIcon = (type: Notification['type']) => {
      switch(type) {
          case 'success': return 'fa-circle-check text-emerald-500';
          case 'error': return 'fa-circle-xmark text-red-500';
          case 'warning': return 'fa-triangle-exclamation text-amber-500';
          default: return 'fa-circle-info text-blue-500';
      }
  };

  return (
    <div className="space-y-8 animate-in pb-10">
      {/* Header */}
      <header className="flex justify-between items-center">
        <div>
            <h1 className="text-3xl font-bold text-slate-800">Beranda</h1>
            <p className="text-slate-500">Ikhtisar & Wawasan Real-time</p>
        </div>
        
        {/* Notification Bell */}
        <div className="relative" ref={notifRef}>
            <button 
                onClick={() => setShowNotif(!showNotif)}
                className="relative w-10 h-10 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 flex items-center justify-center transition-all shadow-sm group"
            >
                <i className="fa-solid fa-bell group-hover:text-blue-600"></i>
                {myNotifs.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-slate-50 animate-pulse">
                        {myNotifs.length > 9 ? '9+' : myNotifs.length}
                    </span>
                )}
            </button>
            
            {showNotif && (
                <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2">
                    <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                        <h3 className="font-bold text-slate-800">Notifikasi</h3>
                        {myNotifs.length > 0 && (
                            <button 
                                onClick={markAllNotificationsAsRead}
                                className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                            >
                                Tandai semua dibaca
                            </button>
                        )}
                    </div>
                    <div className="max-h-[400px] overflow-y-auto">
                        {myNotifs.length === 0 ? (
                            <div className="p-8 text-center text-slate-400">
                                <i className="fa-regular fa-bell-slash text-2xl mb-2"></i>
                                <p className="text-sm">Tidak ada notifikasi baru</p>
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {myNotifs.map(notif => (
                                    <div 
                                        key={notif.id} 
                                        className="p-4 hover:bg-slate-50 transition-colors flex gap-3 bg-blue-50/30"
                                    >
                                        <div className={`mt-1 ${getNotifIcon(notif.type)}`}>
                                            <i className={`fa-solid ${getNotifIcon(notif.type).split(' ')[0]}`}></i>
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-sm font-semibold text-slate-800">
                                                {notif.message}
                                            </p>
                                            <p className="text-xs text-slate-400 mt-1">
                                                {new Date(notif.date).toLocaleDateString('id-ID')} • {new Date(notif.date).toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'})}
                                            </p>
                                        </div>
                                        <div className="w-2 h-2 rounded-full bg-blue-500 mt-2"></div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
      </header>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
            title={isAdmin ? "Total Karyawan" : "Gaji Pokok Saya"} 
            value={isAdmin ? users.filter(u=>u.role==='EMPLOYEE').length : `Rp ${currentUser.baseSalary.toLocaleString('id-ID')}`} 
            icon={isAdmin ? "fa-solid fa-users" : "fa-solid fa-sack-dollar"}
            color="bg-blue-100 text-blue-600" 
        />
        <StatCard 
            title={isAdmin ? "Pinjaman Aktif" : "Sisa Hutang"} 
            value={isAdmin ? activeLoans : `Rp ${myOutstanding.toLocaleString('id-ID')}`} 
            icon={isAdmin ? "fa-solid fa-hand-holding-dollar" : "fa-solid fa-file-invoice-dollar"}
            color={isAdmin ? "bg-amber-100 text-amber-600" : "bg-red-100 text-red-600"} 
        />
        <StatCard 
            title="Penggajian Terakhir" 
            value={lastMonth} 
            icon="fa-solid fa-calendar-check" 
            color="bg-emerald-100 text-emerald-600" 
            subtext={lastPayroll ? 'Berhasil Ditutup' : 'Tidak ada data'}
        />
        <StatCard 
            title="Versi Sistem" 
            value="v2.1.0" 
            icon="fa-solid fa-code-branch" 
            color="bg-purple-100 text-purple-600" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-auto">
          {/* Left Column: Graphs */}
          <div className="lg:col-span-2 h-80">
              <PayrollGraph payrolls={payrolls} currentUser={currentUser} />
          </div>

          {/* Right Column: Alerts & History */}
          <div className="lg:col-span-1 space-y-6">
              <div className={`bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col ${!isAdmin ? 'h-auto' : 'h-full'}`}>
                  <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                      <h3 className="font-bold text-slate-800">Tindakan Diperlukan</h3>
                      <span className="bg-red-100 text-red-600 text-xs font-bold px-2 py-1 rounded-full">{alerts.length}</span>
                  </div>
                  <div className="p-4 space-y-3 flex-1 overflow-y-auto">
                      {alerts.length === 0 ? (
                          <div className="flex flex-col items-center justify-center h-40 text-slate-400">
                              <i className="fa-solid fa-check-circle text-4xl text-emerald-100 mb-2"></i>
                              <p className="text-sm">Semua sistem operasional</p>
                          </div>
                      ) : (
                          alerts.map((alert, idx) => (
                              <div key={idx} className={`p-3 rounded-lg border flex gap-3 items-start ${
                                  alert.type === 'danger' ? 'bg-red-50 border-red-100' :
                                  alert.type === 'warning' ? 'bg-amber-50 border-amber-100' :
                                  'bg-blue-50 border-blue-100'
                              }`}>
                                  <div className={`mt-0.5 ${
                                      alert.type === 'danger' ? 'text-red-500' :
                                      alert.type === 'warning' ? 'text-amber-500' :
                                      'text-blue-500'
                                  }`}>
                                      <i className={`fa-solid ${alert.icon}`}></i>
                                  </div>
                                  <div className="flex-1">
                                      <h4 className={`text-sm font-bold ${
                                          alert.type === 'danger' ? 'text-red-800' :
                                          alert.type === 'warning' ? 'text-amber-800' :
                                          'text-blue-800'
                                      }`}>{alert.title}</h4>
                                      <p className="text-xs text-slate-600 mt-1">{alert.msg}</p>
                                      {alert.link && (
                                          <a href={`#${alert.link}`} className="text-xs font-bold underline mt-2 block opacity-80 hover:opacity-100">Ambil Tindakan</a>
                                      )}
                                  </div>
                              </div>
                          ))
                      )}
                  </div>
              </div>
              
              {/* Recent Payslips for Employees */}
              {!isAdmin && <RecentPayslips payrolls={payrolls} currentUser={currentUser} />}
          </div>
      </div>
      
      {/* Activity Feed */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800">Aktivitas Terkini</h2>
              <span className="text-xs text-slate-400 bg-slate-100 px-2 py-1 rounded-full">6 Tindakan Terakhir</span>
          </div>
          <div className="divide-y divide-slate-50">
              {relevantLogs.length === 0 ? (
                  <div className="p-8 text-center text-slate-400">Tidak ada log aktivitas ditemukan.</div>
              ) : (
                  relevantLogs.map((log) => (
                      <div key={log.id} className="p-4 flex items-center gap-4 hover:bg-slate-50 transition-colors">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${getLogIcon(log.action)}`}>
                              <i className={`fa-solid ${getLogIcon(log.action).split(' ')[0]}`}></i>
                          </div>
                          <div className="flex-1 min-w-0">
                              <div className="flex justify-between items-center mb-0.5">
                                  <p className="text-sm font-bold text-slate-800 truncate">{log.action.replace('_', ' ')}</p>
                                  <span className="text-xs text-slate-400 whitespace-nowrap">{new Date(log.timestamp).toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'})}</span>
                              </div>
                              <p className="text-sm text-slate-500 truncate">{log.details}</p>
                          </div>
                          <div className="hidden sm:block text-right">
                               <span className="text-[10px] font-medium text-slate-400 block">{new Date(log.timestamp).toLocaleDateString('id-ID')}</span>
                          </div>
                      </div>
                  ))
              )}
          </div>
      </div>
    </div>
  );
};

export default Dashboard;