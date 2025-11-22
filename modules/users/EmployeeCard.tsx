import React from 'react';
import { User, Role } from '../../types';

interface EmployeeCardProps {
    user: User;
    salarySummary?: {
        gross: number;
        deduction: number;
        net: number;
    };
    onEdit: () => void;
    onHistory: () => void;
}

const EmployeeCard: React.FC<EmployeeCardProps> = ({ user, salarySummary, onEdit, onHistory }) => {
    const getRoleBadge = (role: Role) => {
        switch(role) {
            case Role.SUPERADMIN: return 'bg-purple-100 text-purple-700 border-purple-200';
            case Role.ADMIN: return 'bg-blue-100 text-blue-700 border-blue-200';
            default: return 'bg-emerald-100 text-emerald-700 border-emerald-200';
        }
    };

    return (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all p-5 flex flex-col">
            <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-bold text-lg shadow-sm">
                        {user.name.charAt(0)}
                    </div>
                    <div>
                        <h3 className="font-bold text-slate-800 text-base">{user.name}</h3>
                        <p className="text-xs text-slate-500">{user.email}</p>
                    </div>
                </div>
                <span className={`text-[10px] font-bold px-2 py-1 rounded-full border uppercase tracking-wider ${getRoleBadge(user.role)}`}>
                    {user.role}
                </span>
            </div>
            
            <div className="space-y-3 mb-6 flex-1">
                <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Divisi</span>
                    <span className="font-medium text-slate-700">{user.division}</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Posisi</span>
                    <span className="font-medium text-slate-700">{user.position}</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-slate-500">PTKP</span>
                    <span className="font-medium text-slate-700 bg-slate-100 px-2 rounded text-xs flex items-center">{user.ptkpStatus}</span>
                </div>
                
                <div className="h-px bg-slate-100 my-2"></div>

                {/* Salary Summary Section */}
                {salarySummary ? (
                    <div className="bg-slate-50 rounded-lg p-3 space-y-2 border border-slate-100">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">Estimasi Bulan Ini</p>
                        <div className="flex justify-between text-xs">
                            <span className="text-slate-500">Pendapatan</span>
                            <span className="font-medium text-blue-600">Rp {salarySummary.gross.toLocaleString('id-ID')}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                            <span className="text-slate-500">Potongan</span>
                            <span className="font-medium text-red-500">-Rp {salarySummary.deduction.toLocaleString('id-ID')}</span>
                        </div>
                        <div className="flex justify-between text-sm pt-1 border-t border-slate-200 mt-1">
                            <span className="font-bold text-slate-600">Gaji Bersih</span>
                            <span className="font-bold text-emerald-600">Rp {salarySummary.net.toLocaleString('id-ID')}</span>
                        </div>
                    </div>
                ) : (
                    <div className="pt-2 border-t border-dashed border-slate-200 flex justify-between items-center">
                        <span className="text-xs font-bold text-slate-400 uppercase">Gaji Pokok</span>
                        <span className="font-mono font-bold text-slate-800">Rp {user.baseSalary.toLocaleString('id-ID')}</span>
                    </div>
                )}
            </div>

            <div className="flex gap-2 mt-auto">
                <button 
                    onClick={onEdit}
                    className="flex-1 bg-white border border-slate-200 text-slate-600 py-2 rounded-lg text-xs font-bold hover:bg-slate-50 hover:text-blue-600 transition-colors flex items-center justify-center gap-2"
                >
                    <i className="fa-solid fa-pen-to-square"></i> Edit
                </button>
                <button 
                    onClick={onHistory}
                    className="flex-1 bg-blue-50 border border-blue-100 text-blue-600 py-2 rounded-lg text-xs font-bold hover:bg-blue-100 transition-colors flex items-center justify-center gap-2"
                >
                    <i className="fa-solid fa-clock-rotate-left"></i> Riwayat
                </button>
            </div>
        </div>
    );
};

export default EmployeeCard;