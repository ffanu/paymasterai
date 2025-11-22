
import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { StoreContext, useAppStore } from './services/store';
import Layout from './components/Layout';

// Modules
import Login from './modules/auth/Login';
import Dashboard from './modules/dashboard/Dashboard';
import AttendancePage from './modules/attendance/AttendancePage';
import LoansPage from './modules/loans/LoansPage';
import OvertimePage from './modules/overtime/OvertimePage';
import PayrollPage from './modules/payroll/PayrollPage';
import UsersPage from './modules/users/UsersPage';
import SettingsPage from './modules/settings/SettingsPage';

const ProtectedRoute = ({ children }: { children?: React.ReactNode }) => {
  const { currentUser, isReady } = React.useContext(StoreContext)!;
  if (!isReady) return null; 
  if (!currentUser) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const AppContent = () => {
  const { isReady } = React.useContext(StoreContext)!;
  if (!isReady) return <div className="h-screen flex items-center justify-center">Loading...</div>;

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Navigate to="/login" replace />} />
      
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="absensi" element={<Navigate to="/attendance" replace />} /> {/* Redirect legacy */}
        <Route path="loans" element={<LoansPage />} />
        <Route path="overtime" element={<OvertimePage />} />
        <Route path="payroll" element={<PayrollPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
};

const App = () => {
  const store = useAppStore();
  return (
    <StoreContext.Provider value={store}>
      <HashRouter>
        <AppContent />
      </HashRouter>
    </StoreContext.Provider>
  );
};

export default App;
