import React from 'react';
import { useStore } from '../../services/store';
import { useNavigate } from 'react-router-dom';
import { Role } from '../../types';

const Login = () => {
  const { users, login } = useStore();
  const navigate = useNavigate();

  const handleLogin = (userId: string) => {
    login(userId);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 p-4">
      <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md animate-in">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-600 text-white rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 shadow-lg shadow-blue-500/30">
            <i className="fa-solid fa-money-bill-wave"></i>
          </div>
          <h1 className="text-2xl font-bold text-slate-800">PayMaster AI</h1>
          <p className="text-slate-500">Sistem Penggajian Perusahaan Aman</p>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Pilih Peran Pengguna</p>
          {users.map((user) => (
            <button
              key={user.id}
              onClick={() => handleLogin(user.id)}
              className="w-full flex items-center justify-between p-4 rounded-xl border border-slate-100 hover:border-blue-500 hover:bg-blue-50 transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                  <i className="fa-solid fa-user-shield"></i>
                </div>
                <div className="text-left">
                  <p className="font-semibold text-slate-800">{user.name}</p>
                  <p className="text-xs text-slate-400">{user.role}</p>
                </div>
              </div>
              <i className="fa-solid fa-chevron-right text-slate-300 group-hover:text-blue-500"></i>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Login;