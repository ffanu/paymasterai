import React from 'react';
import { useStore } from '../services/store';
import { useNavigate } from 'react-router-dom';
import { Role } from '../types';

const Login = () => {
  const { users, login } = useStore();
  const navigate = useNavigate();

  const handleLogin = (userId: string) => {
    login(userId);
    navigate('/dashboard');
  };

  const getRoleBadge = (role: Role) => {
    switch(role) {
      case Role.SUPERADMIN: return 'bg-purple-100 text-purple-700 border-purple-200';
      case Role.ADMIN: return 'bg-blue-100 text-blue-700 border-blue-200';
      default: return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-slate-200">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-600 text-white rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 shadow-lg shadow-blue-200">
            <i className="fa-solid fa-money-bill-wave"></i>
          </div>
          <h1 className="text-2xl font-bold text-slate-800">Welcome Back</h1>
          <p className="text-slate-500">Select a user to simulate login</p>
        </div>

        <div className="space-y-3">
          {users.map((user) => (
            <button
              key={user.id}
              onClick={() => handleLogin(user.id)}
              className="w-full flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-blue-500 hover:shadow-md hover:bg-blue-50 transition-all group bg-white"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 group-hover:bg-blue-200 group-hover:text-blue-700 transition-colors">
                  <i className="fa-solid fa-user"></i>
                </div>
                <div className="text-left">
                  <p className="font-semibold text-slate-800 group-hover:text-blue-700">{user.name}</p>
                  <p className="text-xs text-slate-400">{user.email}</p>
                </div>
              </div>
              <span className={`text-[10px] font-bold px-2 py-1 rounded-full border ${getRoleBadge(user.role)}`}>
                {user.role}
              </span>
            </button>
          ))}
        </div>
        
        <p className="mt-8 text-center text-xs text-slate-400">
          Secure Payroll Management System v1.0
        </p>
      </div>
    </div>
  );
};

export default Login;