
import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Role } from '../types';
import { useStore } from '../services/store';

const Sidebar = () => {
  const { currentUser, logout, isReady } = useStore();
  const location = useLocation();
  const [isSettingsOpen, setIsSettingsOpen] = useState(true);

  if (!isReady) return null;

  const isAdmin = currentUser?.role === Role.ADMIN || currentUser?.role === Role.SUPERADMIN;
  const isSuper = currentUser?.role === Role.SUPERADMIN;

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 group ${
      isActive
        ? 'bg-blue-600 text-white shadow-md shadow-blue-900/20'
        : 'text-slate-400 hover:bg-slate-800 hover:text-white'
    }`;

  const iconClass = (isActive: boolean) => 
    `w-5 text-center transition-colors ${isActive ? 'text-blue-200' : 'text-slate-500 group-hover:text-slate-300'}`;

  const SectionHeader = ({ title }: { title: string }) => (
    <p className="px-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 mt-6 first:mt-0">
      {title}
    </p>
  );

  return (
    <aside className="w-64 bg-slate-900 text-white flex flex-col h-screen fixed left-0 top-0 border-r border-slate-800 z-20 shadow-xl">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-br from-blue-500 to-blue-700 w-8 h-8 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
            <i className="fa-solid fa-bolt text-sm"></i>
          </div>
          <span className="text-lg font-bold tracking-tight text-white">PayMaster</span>
        </div>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto py-6 px-3 custom-scrollbar">
        
        {/* MAIN SECTION */}
        <SectionHeader title="Utama" />
        <div className="space-y-1">
          <NavLink to="/dashboard" className={linkClass}>
            {({ isActive }) => (
              <>
                <i className={`fa-solid fa-chart-pie ${iconClass(isActive)}`}></i>
                Beranda
              </>
            )}
          </NavLink>
        </div>

        {/* FINANCE SECTION */}
        <SectionHeader title="Keuangan" />
        <div className="space-y-1">
          <NavLink to="/loans" className={linkClass}>
             {({ isActive }) => (
              <>
                <i className={`fa-solid fa-hand-holding-dollar ${iconClass(isActive)}`}></i>
                Pinjaman
              </>
            )}
          </NavLink>
          <NavLink to="/overtime" className={linkClass}>
             {({ isActive }) => (
              <>
                <i className={`fa-solid fa-stopwatch ${iconClass(isActive)}`}></i>
                Lembur
              </>
            )}
          </NavLink>
          <NavLink to="/payroll" className={linkClass}>
             {({ isActive }) => (
              <>
                <i className={`fa-solid fa-file-invoice-dollar ${iconClass(isActive)}`}></i>
                {isAdmin ? 'Penggajian' : 'History Gajian'}
              </>
            )}
          </NavLink>
        </div>

        {/* ADMIN SECTION */}
        {isAdmin && (
          <>
            <SectionHeader title="Administrasi" />
            <div className="space-y-1">
              <NavLink to="/attendance" className={linkClass}>
                {({ isActive }) => (
                  <>
                    <i className={`fa-solid fa-clock ${iconClass(isActive)}`}></i>
                    Absensi
                  </>
                )}
              </NavLink>
              <NavLink to="/users" className={linkClass}>
                {({ isActive }) => (
                  <>
                    <i className={`fa-solid fa-users-gear ${iconClass(isActive)}`}></i>
                    Karyawan
                  </>
                )}
              </NavLink>
            </div>

            {/* SETTINGS SUBMENU */}
            {isSuper && (
              <div className="mt-2">
                <button 
                  onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                  className="w-full flex items-center justify-between px-3 py-2 text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <i className="fa-solid fa-sliders w-5 text-center"></i>
                    Pengaturan
                  </div>
                  <i className={`fa-solid fa-chevron-down text-xs transition-transform ${isSettingsOpen ? 'rotate-180' : ''}`}></i>
                </button>
                
                {isSettingsOpen && (
                  <div className="pl-10 mt-1 space-y-1 border-l border-slate-800 ml-4">
                    <NavLink to="/settings?tab=profile" className={({isActive}) => `block py-2 text-xs ${location.search.includes('profile') ? 'text-blue-400 font-bold' : 'text-slate-500 hover:text-slate-300'}`}>
                      Profil Perusahaan
                    </NavLink>
                    <NavLink to="/settings?tab=finance" className={({isActive}) => `block py-2 text-xs ${location.search.includes('finance') ? 'text-blue-400 font-bold' : 'text-slate-500 hover:text-slate-300'}`}>
                      PTKP & Lembur
                    </NavLink>
                    <NavLink to="/settings?tab=allowance" className={({isActive}) => `block py-2 text-xs ${location.search.includes('allowance') ? 'text-blue-400 font-bold' : 'text-slate-500 hover:text-slate-300'}`}>
                      Tunjangan
                    </NavLink>
                    <NavLink to="/settings?tab=backup" className={({isActive}) => `block py-2 text-xs ${location.search.includes('backup') ? 'text-blue-400 font-bold' : 'text-slate-500 hover:text-slate-300'}`}>
                      Backup Data
                    </NavLink>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </nav>

      {/* FOOTER SECTION */}
      <div className="p-4 border-t border-slate-800 bg-slate-900/50">
        <div className="flex items-center gap-3 mb-4 px-2">
           <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-slate-300 text-xs">
              {currentUser?.name.charAt(0)}
           </div>
           <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{currentUser?.name}</p>
              <p className="text-xs text-slate-500 truncate capitalize">{currentUser?.role.toLowerCase()}</p>
           </div>
        </div>
        <button 
          onClick={logout} 
          className="w-full flex items-center gap-2 text-slate-400 hover:text-white hover:bg-red-500/10 hover:border-red-500/50 border border-transparent transition-all text-sm px-3 py-2 rounded-lg group"
        >
          <i className="fa-solid fa-right-from-bracket w-5 text-center group-hover:text-red-400 transition-colors"></i> 
          Keluar
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
