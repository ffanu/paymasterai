import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../services/store';
import { Role, Notification } from '../types';

const StatCard = ({ title, value, icon, color }: any) => (
  <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
    <div>
      <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
      <h3 className="text-2xl font-bold text-slate-800">{value}</h3>
    </div>
    <div className={`w-12 h-12 rounded-lg ${color} flex items-center justify-center text-xl`}>
      <i className={icon}></i>
    </div>
  </div>
);

const Dashboard = () => {
  const { currentUser, payrolls, loans, users, notifications, markNotificationAsRead, markAllNotificationsAsRead } = useStore();
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  // Close notifications on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
            setShowNotifications(false);
        }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!currentUser) return null;

  const isAdmin = currentUser.role === Role.ADMIN || currentUser.role === Role.SUPERADMIN;

  // Stats Logic
  const activeLoans = loans.filter(l => l.remainingAmount > 0).length;
  const lastPayroll = payrolls[payrolls.length - 1];
  const lastMonth = lastPayroll ? lastPayroll.month : 'N/A';
  
  const myLoans = loans.filter(l => l.employeeId === currentUser.id);
  const myTotalLoan = myLoans.reduce((acc, l) => acc + l.remainingAmount, 0);

  // Notification Logic
  const myNotifications = notifications
    .filter(n => n.userId === currentUser.id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  
  const unreadCount = myNotifications.filter(n => !n.isRead).length;

  const getNotifIcon = (type: Notification['type']) => {
      switch(type) {
          case 'success': return 'fa-circle-check text-emerald-500';
          case 'error': return 'fa-circle-xmark text-red-500';
          case 'warning': return 'fa-triangle-exclamation text-amber-500';
          default: return 'fa-circle-info text-blue-500';
      }
  };

  return (
    <div className="space-y-6 relative">
      <header className="mb-8 flex justify-between items-start">
        <div>
            <h1 className="text-3xl font-bold text-slate-800">Dashboard</h1>
            <p className="text-slate-500">Overview of payroll activities</p>
        </div>

        {/* Notification Bell */}
        <div className="relative" ref={notifRef}>
            <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative w-10 h-10 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 flex items-center justify-center transition-all shadow-sm"
            >
                <i className="fa-solid fa-bell"></i>
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-slate-50 animate-pulse">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {/* Notification Dropdown */}
            {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 overflow-hidden animate-fade-in">
                    <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                        <h3 className="font-bold text-slate-800">Notifications</h3>
                        {unreadCount > 0 && (
                            <button 
                                onClick={markAllNotificationsAsRead}
                                className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                            >
                                Mark all read
                            </button>
                        )}
                    </div>
                    <div className="max-h-[400px] overflow-y-auto">
                        {myNotifications.length === 0 ? (
                            <div className="p-8 text-center text-slate-400">
                                <i className="fa-regular fa-bell-slash text-2xl mb-2"></i>
                                <p className="text-sm">No notifications yet</p>
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {myNotifications.map(notif => (
                                    <div 
                                        key={notif.id} 
                                        onClick={() => !notif.isRead && markNotificationAsRead(notif.id)}
                                        className={`p-4 hover:bg-slate-50 transition-colors cursor-pointer flex gap-3 ${!notif.isRead ? 'bg-blue-50/30' : ''}`}
                                    >
                                        <div className={`mt-1 ${getNotifIcon(notif.type)}`}>
                                            <i className={`fa-solid ${getNotifIcon(notif.type).split(' ')[0]}`}></i>
                                        </div>
                                        <div className="flex-1">
                                            <p className={`text-sm ${!notif.isRead ? 'font-semibold text-slate-800' : 'text-slate-600'}`}>
                                                {notif.message}
                                            </p>
                                            <p className="text-xs text-slate-400 mt-1">
                                                {new Date(notif.date).toLocaleDateString()} • {new Date(notif.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                            </p>
                                        </div>
                                        {!notif.isRead && (
                                            <div className="w-2 h-2 rounded-full bg-blue-500 mt-2"></div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
      </header>

      {isAdmin ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard 
            title="Total Employees" 
            value={users.filter(u => u.role === Role.EMPLOYEE).length} 
            icon="fa-solid fa-users" 
            color="bg-blue-100 text-blue-600" 
          />
          <StatCard 
            title="Active Loans" 
            value={activeLoans} 
            icon="fa-solid fa-file-invoice-dollar" 
            color="bg-amber-100 text-amber-600" 
          />
          <StatCard 
            title="Last Payroll" 
            value={lastMonth} 
            icon="fa-solid fa-calendar-check" 
            color="bg-emerald-100 text-emerald-600" 
          />
          <StatCard 
            title="Pending Loans" 
            value={loans.filter(l => l.status === 'PENDING').length} 
            icon="fa-solid fa-clock" 
            color="bg-purple-100 text-purple-600" 
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard 
            title="Base Salary" 
            value={`$${currentUser.baseSalary.toLocaleString()}`} 
            icon="fa-solid fa-sack-dollar" 
            color="bg-emerald-100 text-emerald-600" 
          />
          <StatCard 
            title="Outstanding Loan" 
            value={`$${myTotalLoan.toLocaleString()}`} 
            icon="fa-solid fa-credit-card" 
            color="bg-red-100 text-red-600" 
          />
           <StatCard 
            title="Last Payslip" 
            value={lastMonth} 
            icon="fa-solid fa-receipt" 
            color="bg-blue-100 text-blue-600" 
          />
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-lg font-bold text-slate-800 mb-4">Recent Activity</h2>
        <div className="space-y-4">
          {/* Activity Feed Mock */}
          <div className="flex items-start gap-4 pb-4 border-b border-slate-100">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-xs">
              <i className="fa-solid fa-info"></i>
            </div>
            <div>
              <p className="text-sm text-slate-800 font-medium">System Login</p>
              <p className="text-xs text-slate-500">You logged in as {currentUser.role}</p>
            </div>
          </div>
          {payrolls.slice(-2).map(pr => (
             <div key={pr.id} className="flex items-start gap-4 pb-4 border-b border-slate-100">
             <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 text-xs">
               <i className="fa-solid fa-check"></i>
             </div>
             <div>
               <p className="text-sm text-slate-800 font-medium">Payroll Closed: {pr.month}</p>
               <p className="text-xs text-slate-500">Processed {pr.slips.length} employees</p>
             </div>
           </div>
          ))}
          {/* Show latest notifications in feed as well */}
          {myNotifications.slice(0, 3).map(notif => (
               <div key={`feed-${notif.id}`} className="flex items-start gap-4 pb-4 border-b border-slate-100">
                <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 text-xs">
                  <i className="fa-solid fa-bell"></i>
                </div>
                <div>
                  <p className="text-sm text-slate-800 font-medium">{notif.message}</p>
                  <p className="text-xs text-slate-500">{new Date(notif.date).toLocaleDateString()}</p>
                </div>
              </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;