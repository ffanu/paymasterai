import React, { useState } from 'react';
import { useStore } from '../services/store';
import { Role, LoanStatus, Loan, LoanType, InterestMethod } from '../types';

const Loans = () => {
  const { 
    currentUser, loans, loanTypes, addLoanType, deleteLoanType, bulkDeleteLoanTypes, bulkToggleLoanTypeStatus,
    requestLoan, updateLoan, cancelLoan, approveLoan, rejectLoan, users 
  } = useStore();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTypesModalOpen, setIsTypesModalOpen] = useState(false);
  
  // Request/Edit Form State
  const [editingLoanId, setEditingLoanId] = useState<string | null>(null);
  const [amount, setAmount] = useState(1000);
  const [selectedTypeId, setSelectedTypeId] = useState('');
  const [reason, setReason] = useState('');
  const [generatedAppId, setGeneratedAppId] = useState('');

  // Approval State
  const [approvalInstallment, setApprovalInstallment] = useState(100);

  // Type Management State
  const [newTypeName, setNewTypeName] = useState('');
  const [newTypeRate, setNewTypeRate] = useState(0);
  const [newTypeDesc, setNewTypeDesc] = useState('');
  const [newTypeMethod, setNewTypeMethod] = useState<InterestMethod>(InterestMethod.SIMPLE);
  
  // Bulk Selection State for Types
  const [selectedTypeIds, setSelectedTypeIds] = useState<Set<string>>(new Set());

  // Search State
  const [searchQuery, setSearchQuery] = useState('');

  if (!currentUser) return null;
  const isAdmin = currentUser.role === Role.ADMIN || currentUser.role === Role.SUPERADMIN;

  const generateId = () => `LN-${Math.floor(100000 + Math.random() * 900000)}`;

  const openNewRequestModal = () => {
    setEditingLoanId(null);
    setAmount(1000);
    setReason('');
    // Default to first available active type
    const activeTypes = loanTypes.filter(lt => !lt.isDisabled);
    setSelectedTypeId(activeTypes.length > 0 ? activeTypes[0].id : '');
    setGeneratedAppId(generateId());
    setIsModalOpen(true);
  };

  const openEditModal = (loan: Loan) => {
    setEditingLoanId(loan.id);
    setAmount(loan.principalAmount || loan.totalAmount);
    setSelectedTypeId(loan.loanTypeId || (loanTypes[0] ? loanTypes[0].id : ''));
    setReason(loan.reason);
    setIsModalOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const activeTypes = loanTypes.filter(lt => !lt.isDisabled);
    if (!selectedTypeId && activeTypes.length > 0) return;

    if (editingLoanId) {
      updateLoan(editingLoanId, { 
        principalAmount: amount, 
        loanTypeId: selectedTypeId,
        reason 
      });
    } else {
      requestLoan({
        applicationId: generatedAppId,
        employeeId: currentUser.id,
        principalAmount: amount,
        loanTypeId: selectedTypeId,
        reason
      });
    }
    
    setIsModalOpen(false);
    setAmount(1000);
    setReason('');
    setEditingLoanId(null);
  };

  const handleAddType = (e: React.FormEvent) => {
    e.preventDefault();
    addLoanType({
      name: newTypeName,
      interestRate: newTypeRate,
      description: newTypeDesc,
      isDisabled: false,
      calculationMethod: newTypeMethod
    });
    setNewTypeName('');
    setNewTypeRate(0);
    setNewTypeDesc('');
    setNewTypeMethod(InterestMethod.SIMPLE);
  };

  // Bulk Action Handlers
  const toggleSelectAllTypes = () => {
    if (selectedTypeIds.size === loanTypes.length) {
      setSelectedTypeIds(new Set());
    } else {
      setSelectedTypeIds(new Set(loanTypes.map(lt => lt.id)));
    }
  };

  const toggleSelectType = (id: string) => {
    const newSet = new Set(selectedTypeIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedTypeIds(newSet);
  };

  const handleBulkDelete = () => {
    if (confirm(`Delete ${selectedTypeIds.size} selected loan types?`)) {
      bulkDeleteLoanTypes(Array.from(selectedTypeIds));
      setSelectedTypeIds(new Set());
    }
  };

  const handleBulkStatusChange = (status: boolean) => {
    bulkToggleLoanTypeStatus(Array.from(selectedTypeIds), status);
    setSelectedTypeIds(new Set());
  };

  // Helper for calculations
  const calculateTotalPreview = (principal: number, type?: LoanType) => {
      if (!type) return principal;
      const rate = type.interestRate;
      if (rate === 0) return principal;

      if (type.calculationMethod === InterestMethod.COMPOUND) {
          // P * (1 + r/n)^(nt) -> 12 months default assumption
          return principal * Math.pow((1 + (rate/100)/12), 12);
      } else {
          return principal + (principal * (rate / 100));
      }
  };

  // First filter by role visibility
  const roleVisibleLoans = isAdmin 
    ? loans 
    : loans.filter(l => l.employeeId === currentUser.id);

  // Then filter by search query
  const filteredLoans = roleVisibleLoans.filter(loan => {
    const employeeName = users.find(u => u.id === loan.employeeId)?.name || '';
    const query = searchQuery.toLowerCase();
    const appId = loan.applicationId ? loan.applicationId.toLowerCase() : '';
    return (
      employeeName.toLowerCase().includes(query) ||
      loan.status.toLowerCase().includes(query) ||
      appId.includes(query)
    );
  });

  const getStatusColor = (status: LoanStatus) => {
    switch(status) {
      case LoanStatus.APPROVED: return 'bg-emerald-100 text-emerald-700';
      case LoanStatus.PENDING: return 'bg-amber-100 text-amber-700';
      case LoanStatus.REJECTED: return 'bg-red-100 text-red-700';
      case LoanStatus.PAID: return 'bg-blue-100 text-blue-700';
      case LoanStatus.CANCELLED: return 'bg-slate-100 text-slate-500 border border-slate-200';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const editingLoan = editingLoanId ? loans.find(l => l.id === editingLoanId) : null;
  const selectedType = loanTypes.find(lt => lt.id === selectedTypeId);
  
  // Real-time Calculation Vars
  const previewTotalRepayment = calculateTotalPreview(amount, selectedType);
  const previewInterestAmount = previewTotalRepayment - amount;

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Loan Management</h1>
          <p className="text-slate-500">Track and manage employee loans</p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
              <i className="fa-solid fa-search"></i>
            </span>
            <input 
              type="text" 
              placeholder="Search ID, name..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm"
            />
          </div>

          {isAdmin && (
             <button 
             onClick={() => {
               setIsTypesModalOpen(true);
               setSelectedTypeIds(new Set());
             }}
             className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg hover:bg-slate-50 shadow-sm whitespace-nowrap font-medium text-sm"
           >
             <i className="fa-solid fa-gear mr-2"></i> Loan Types
           </button>
          )}

          {!isAdmin && (
            <button 
              onClick={openNewRequestModal}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 shadow-sm flex items-center gap-2 whitespace-nowrap"
            >
              <i className="fa-solid fa-plus"></i> <span className="hidden sm:inline">Request Loan</span>
            </button>
          )}
        </div>
      </header>

      {/* Loan List */}
      <div className="grid gap-4">
        {filteredLoans.length === 0 && (
          <div className="text-center py-10 bg-white rounded-xl border border-slate-200 border-dashed">
            <div className="text-slate-300 text-4xl mb-3"><i className="fa-solid fa-file-invoice"></i></div>
            <p className="text-slate-500">No loan records found matching your criteria.</p>
          </div>
        )}
        
        {filteredLoans.map(loan => {
          const employeeName = users.find(u => u.id === loan.employeeId)?.name || 'Unknown';
          
          // Safe calculations for progress
          const total = loan.totalAmount > 0 ? loan.totalAmount : 1;
          const currentPaid = Math.max(0, total - loan.remainingAmount);
          const progressPercent = Math.min(100, Math.max(0, (currentPaid / total) * 100));
          
          // Projected progress
          const nextPaid = Math.min(total, currentPaid + loan.monthlyInstallment);
          const nextProgressPercent = Math.min(100, Math.max(0, (nextPaid / total) * 100));
          
          const installmentsPaid = loan.monthlyInstallment > 0 
            ? Math.floor(currentPaid / loan.monthlyInstallment) 
            : 0;

          // Interest Accrual Calculation
          const totalInterest = loan.totalAmount - loan.principalAmount;
          const interestRatio = totalInterest / total;
          const interestPaidSoFar = currentPaid * interestRatio;
          const principalPaidSoFar = currentPaid - interestPaidSoFar;

          return (
            <div key={loan.id} className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col md:flex-row md:items-start justify-between gap-6 relative group">
              <div className="flex-1 w-full">
                <div className="flex items-center justify-between mb-2">
                   <div className="flex items-center gap-3 flex-wrap">
                        <span className={`text-xs font-bold px-2 py-1 rounded-full uppercase ${getStatusColor(loan.status)}`}>
                            {loan.status}
                        </span>
                        
                        {/* Application ID Badge */}
                        <div className="flex items-center gap-2 bg-slate-100 px-2 py-1 rounded border border-slate-200" title="Loan Application ID">
                            <i className="fa-solid fa-hashtag text-slate-400 text-xs"></i>
                            <span className="text-xs text-slate-700 font-mono font-bold">
                              {loan.applicationId || 'LEGACY'}
                            </span>
                        </div>

                        <span className="text-xs text-slate-400">| {new Date(loan.createdAt).toLocaleDateString()}</span>
                   </div>
                   <div className="flex gap-2">
                        {loan.calculationMethod === InterestMethod.COMPOUND && (
                            <span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded border border-purple-100 text-xs font-bold" title="Monthly Compound (1yr base)">
                                Compound
                            </span>
                        )}
                        <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-100 text-xs font-bold">
                            {loan.loanTypeName || 'General Loan'} ({loan.interestRate || 0}%)
                        </span>
                   </div>
                </div>
                
                <h3 className="font-bold text-slate-800 text-lg mb-1">
                  {isAdmin ? `${employeeName}: ` : ''} ${loan.principalAmount.toLocaleString()} <span className="text-xs font-normal text-slate-500">(Principal)</span>
                </h3>
                <p className="text-sm text-slate-500 mb-4">{loan.reason}</p>

                {/* Detailed Breakdown for Approved Loans */}
                {loan.status === LoanStatus.APPROVED ? (
                    <div className="bg-slate-50 rounded-lg border border-slate-200 p-4 space-y-3">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                                <span className="block text-xs text-slate-500 font-bold uppercase mb-1">Total Debt</span>
                                <span className="font-medium text-slate-700" title="Principal + Interest">
                                    ${loan.totalAmount.toLocaleString()}
                                </span>
                            </div>
                            <div>
                                <span className="block text-xs text-slate-500 font-bold uppercase mb-1">Interest</span>
                                <span className="font-medium text-slate-700">
                                    ${totalInterest.toLocaleString()}
                                </span>
                            </div>
                             <div>
                                <span className="block text-xs text-slate-500 font-bold uppercase mb-1">Monthly Inst.</span>
                                <span className="font-medium text-slate-700">${loan.monthlyInstallment.toLocaleString()}</span>
                            </div>
                            <div>
                                <span className="block text-xs text-slate-500 font-bold uppercase mb-1">Paid Count</span>
                                <span className="font-medium text-emerald-600">{installmentsPaid}</span>
                            </div>
                        </div>

                         {/* Interest vs Principal Breakdown */}
                         <div className="grid grid-cols-2 gap-4 border-t border-slate-200 pt-2 mt-2">
                            <div>
                                <span className="block text-[10px] text-slate-400 font-bold uppercase mb-0.5">Principal Repaid</span>
                                <span className="text-xs font-medium text-slate-700">${principalPaidSoFar.toLocaleString(undefined, {maximumFractionDigits: 2})}</span>
                            </div>
                            <div>
                                <span className="block text-[10px] text-slate-400 font-bold uppercase mb-0.5">Interest Paid (Accrued)</span>
                                <span className="text-xs font-medium text-emerald-600">${interestPaidSoFar.toLocaleString(undefined, {maximumFractionDigits: 2})}</span>
                            </div>
                         </div>
                        
                        {/* Visual Progress Bar */}
                        <div className="space-y-1 pt-2 border-t border-slate-200 mt-2">
                            <div className="flex justify-between text-xs">
                                <span className="text-slate-500 font-medium">Repayment Progress</span>
                                <span className="font-bold text-emerald-600">{progressPercent.toFixed(0)}%</span>
                            </div>
                            <div className="h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200 relative">
                                {/* Projected */}
                                {loan.remainingAmount > 0 && (
                                    <div 
                                        className="h-full absolute top-0 left-0 bg-emerald-100 transition-all duration-500" 
                                        style={{ width: `${nextProgressPercent}%` }}
                                        title="Projected after next payment"
                                    ></div>
                                )}
                                {/* Current */}
                                <div 
                                    className="h-full absolute top-0 left-0 bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-r-full transition-all duration-1000 shadow-[0_0_10px_rgba(16,185,129,0.3)]" 
                                    style={{ width: `${progressPercent}%` }}
                                ></div>
                            </div>
                             <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                                <span>Paid: <span className="text-slate-600">${currentPaid.toLocaleString()}</span></span>
                                <span>Remaining: <span className="text-slate-600">${loan.remainingAmount.toLocaleString()}</span></span>
                            </div>
                        </div>
                    </div>
                ) : (
                    // Default View for non-approved loans
                    <div className="bg-slate-50 rounded p-3 text-sm border border-slate-200 flex justify-between">
                         <span className="text-slate-500">Est. Repayment Amount:</span>
                         <span className="font-bold text-slate-700">${loan.totalAmount.toLocaleString()}</span>
                    </div>
                )}
              </div>

              {/* Employee Actions for Pending Loans */}
              {!isAdmin && loan.status === LoanStatus.PENDING && loan.employeeId === currentUser.id && (
                <div className="flex gap-2 md:self-start">
                   <button 
                    onClick={() => openEditModal(loan)}
                    className="flex items-center gap-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors text-sm font-medium"
                    title="Edit Request"
                   >
                    <i className="fa-solid fa-pen-to-square"></i> Edit
                  </button>
                  <button 
                    onClick={() => {
                        if(confirm('Are you sure you want to cancel this loan request?')) {
                            cancelLoan(loan.id);
                        }
                    }}
                    className="flex items-center gap-2 text-slate-400 hover:text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors text-sm font-medium"
                    title="Cancel Request"
                   >
                    <i className="fa-solid fa-trash"></i> Cancel
                  </button>
                </div>
              )}

              {/* Admin Actions for Pending Loans */}
              {isAdmin && loan.status === LoanStatus.PENDING && (
                <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200 mt-2 md:mt-0">
                  <div className="flex flex-col">
                    <label className="text-[10px] uppercase font-bold text-slate-500">Monthly Installment</label>
                    <input 
                      type="number" 
                      value={approvalInstallment}
                      onChange={(e) => setApprovalInstallment(Number(e.target.value))}
                      className="w-32 bg-white border border-slate-300 rounded px-2 py-1 text-sm"
                    />
                  </div>
                  <button 
                    onClick={() => approveLoan(loan.id, approvalInstallment)}
                    className="bg-emerald-500 hover:bg-emerald-600 text-white w-8 h-8 rounded flex items-center justify-center"
                    title="Approve"
                  >
                    <i className="fa-solid fa-check"></i>
                  </button>
                  <button 
                    onClick={() => rejectLoan(loan.id)}
                    className="bg-red-500 hover:bg-red-600 text-white w-8 h-8 rounded flex items-center justify-center"
                    title="Reject"
                  >
                    <i className="fa-solid fa-xmark"></i>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Request/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <h2 className="text-xl font-bold mb-4">
              {editingLoan ? 'Edit Request' : 'Request a Loan'}
            </h2>

            {/* ID Display */}
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mb-4 flex justify-between items-center">
               <span className="text-sm text-slate-500 font-medium">Application ID</span>
               <span className="text-sm font-mono font-bold text-slate-700 tracking-wider bg-white px-2 py-0.5 rounded border border-slate-200">
                   {editingLoan ? editingLoan.applicationId : generatedAppId}
               </span>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
               {/* Loan Type Selector */}
              <div>
                 <label className="block text-sm font-medium text-slate-700 mb-1">Loan Type</label>
                 <select 
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                    value={selectedTypeId}
                    onChange={(e) => setSelectedTypeId(e.target.value)}
                    required
                 >
                    <option value="" disabled>Select a type</option>
                    {loanTypes
                        .filter(lt => !lt.isDisabled || lt.id === selectedTypeId) // Show disabled only if selected
                        .map(lt => (
                        <option key={lt.id} value={lt.id}>
                            {lt.name} ({lt.interestRate}% - {lt.calculationMethod}) {lt.isDisabled ? '[DISABLED]' : ''}
                        </option>
                    ))}
                 </select>
                 {selectedType && (
                     <p className="text-xs text-slate-500 mt-1">{selectedType.description}</p>
                 )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Principal Amount ($)</label>
                <input 
                  type="number" 
                  min="100" 
                  required
                  value={amount}
                  onChange={e => setAmount(Number(e.target.value))}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" 
                />
              </div>
              
              {/* Enhanced Real-time Preview */}
              <div className="bg-blue-50/50 rounded-xl border border-blue-100 p-4 space-y-3">
                  <div className="flex items-center gap-2 mb-2">
                     <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                     <h3 className="text-xs font-bold text-blue-800 uppercase tracking-wider">
                        Live Repayment Preview
                     </h3>
                  </div>
                  
                  {selectedType ? (
                      <div className="space-y-2">
                           <div className="flex justify-between items-center text-sm">
                              <span className="text-slate-600">Requested Principal</span>
                              <span className="font-medium text-slate-900">${amount.toLocaleString()}</span>
                           </div>
                           <div className="flex justify-between items-center text-sm">
                              <span className="text-slate-600">Interest Rate ({selectedType.name})</span>
                              <span className="font-medium text-slate-900 bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs">
                                  {selectedType.interestRate}% ({selectedType.calculationMethod})
                              </span>
                           </div>
                           <div className="flex justify-between items-center text-sm">
                              <span className="text-slate-600">Total Interest</span>
                              <span className="font-medium text-red-600">+${previewInterestAmount.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                           </div>
                           <div className="h-px bg-blue-200/50 my-2"></div>
                           <div className="flex justify-between items-center">
                              <span className="text-sm font-bold text-slate-700">Total Repayment</span>
                              {/* Animated Total Amount */}
                              <span 
                                key={previewTotalRepayment} 
                                className="text-lg font-bold text-blue-700 transition-all duration-300 transform scale-100"
                              >
                                  ${previewTotalRepayment.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                              </span>
                           </div>
                           <p className="text-[10px] text-slate-400 text-center mt-2">
                               * Monthly installments will be set by Admin upon approval.
                           </p>
                      </div>
                  ) : (
                      <div className="text-center text-slate-400 text-sm py-2">
                          Select a loan type to view repayment details.
                      </div>
                  )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Reason</label>
                <textarea 
                  required
                  rows={3}
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                ></textarea>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="text-slate-500 hover:text-slate-800 font-medium"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
                >
                  {editingLoanId ? 'Update Request' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Loan Types Modal */}
      {isTypesModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
                <div className="p-6 border-b border-slate-200 flex justify-between items-center">
                    <h2 className="text-xl font-bold text-slate-800">Manage Loan Types</h2>
                    <button onClick={() => setIsTypesModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                        <i className="fa-solid fa-xmark text-xl"></i>
                    </button>
                </div>
                
                {/* Bulk Action Bar */}
                {selectedTypeIds.size > 0 && (
                    <div className="bg-blue-50 px-6 py-3 border-b border-blue-100 flex items-center justify-between animate-fade-in">
                        <span className="text-sm font-bold text-blue-800">{selectedTypeIds.size} selected</span>
                        <div className="flex items-center gap-2">
                             <button 
                                onClick={() => handleBulkStatusChange(false)}
                                className="bg-white border border-blue-200 text-blue-600 hover:bg-blue-100 text-xs font-bold px-3 py-1.5 rounded shadow-sm transition-colors"
                            >
                                Enable
                            </button>
                            <button 
                                onClick={() => handleBulkStatusChange(true)}
                                className="bg-white border border-slate-300 text-slate-600 hover:bg-slate-100 text-xs font-bold px-3 py-1.5 rounded shadow-sm transition-colors"
                            >
                                Disable
                            </button>
                            <div className="h-4 w-px bg-blue-200 mx-2"></div>
                            <button 
                                onClick={handleBulkDelete}
                                className="bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 text-xs font-bold px-3 py-1.5 rounded shadow-sm transition-colors"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                )}

                <div className="p-6 overflow-y-auto flex-1">
                    {/* Add Form */}
                    <form onSubmit={handleAddType} className="bg-slate-50 p-4 rounded-xl border border-slate-200 mb-6">
                        <h3 className="text-sm font-bold text-slate-700 mb-3">Add New Loan Type</h3>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-3">
                            <input 
                                type="text" 
                                placeholder="Name (e.g. Education)"
                                className="border border-slate-300 rounded px-3 py-2 text-sm"
                                value={newTypeName}
                                onChange={e => setNewTypeName(e.target.value)}
                                required
                            />
                             <select
                                className="border border-slate-300 rounded px-3 py-2 text-sm"
                                value={newTypeMethod}
                                onChange={e => setNewTypeMethod(e.target.value as InterestMethod)}
                            >
                                <option value={InterestMethod.SIMPLE}>Simple Interest</option>
                                <option value={InterestMethod.COMPOUND}>Compound (12mo)</option>
                            </select>
                            <input 
                                type="number" 
                                placeholder="Rate %"
                                className="border border-slate-300 rounded px-3 py-2 text-sm"
                                value={newTypeRate}
                                onChange={e => setNewTypeRate(parseFloat(e.target.value))}
                                required
                                min="0"
                                step="0.1"
                            />
                            <input 
                                type="text" 
                                placeholder="Description"
                                className="border border-slate-300 rounded px-3 py-2 text-sm"
                                value={newTypeDesc}
                                onChange={e => setNewTypeDesc(e.target.value)}
                                required
                            />
                        </div>
                        <button type="submit" className="bg-slate-800 text-white text-sm px-4 py-2 rounded hover:bg-slate-900">
                            <i className="fa-solid fa-plus mr-1"></i> Add Type
                        </button>
                    </form>

                    {/* List */}
                    <div className="space-y-2">
                        <div className="flex items-center px-4 pb-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
                            <input 
                                type="checkbox"
                                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 mr-4"
                                checked={selectedTypeIds.size > 0 && selectedTypeIds.size === loanTypes.length}
                                onChange={toggleSelectAllTypes}
                            />
                            <span>Available Types</span>
                        </div>
                        
                        {loanTypes.length === 0 && (
                            <div className="text-center py-4 text-slate-400 text-sm italic">No loan types defined.</div>
                        )}

                        {loanTypes.map(lt => (
                            <div key={lt.id} className={`flex items-center justify-between p-4 border rounded-lg transition-colors ${selectedTypeIds.has(lt.id) ? 'bg-blue-50 border-blue-200' : 'border-slate-100 hover:bg-slate-50'} ${lt.isDisabled ? 'opacity-60 bg-slate-50' : ''}`}>
                                <div className="flex items-center gap-4">
                                     <input 
                                        type="checkbox"
                                        className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
                                        checked={selectedTypeIds.has(lt.id)}
                                        onChange={() => toggleSelectType(lt.id)}
                                    />
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-slate-800">{lt.name}</span>
                                            <span className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded font-bold">{lt.interestRate}%</span>
                                            <span className="bg-slate-100 text-slate-600 text-[10px] px-1.5 py-0.5 rounded font-bold">{lt.calculationMethod}</span>
                                            {lt.isDisabled && <span className="bg-slate-200 text-slate-600 text-[10px] px-1.5 py-0.5 rounded uppercase font-bold tracking-wide">Disabled</span>}
                                        </div>
                                        <p className="text-sm text-slate-500">{lt.description}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                     <button
                                        onClick={() => bulkToggleLoanTypeStatus([lt.id], !lt.isDisabled)}
                                        className="text-slate-400 hover:text-slate-600 p-2 text-xs"
                                        title={lt.isDisabled ? "Enable" : "Disable"}
                                     >
                                         <i className={`fa-solid ${lt.isDisabled ? 'fa-toggle-off' : 'fa-toggle-on text-emerald-500'}`}></i>
                                     </button>
                                     <button 
                                        onClick={() => {
                                            if(confirm('Delete this loan type? Existing loans will keep their historical type info.')) {
                                                deleteLoanType(lt.id);
                                            }
                                        }}
                                        className="text-red-400 hover:text-red-600 p-2"
                                        title="Delete"
                                    >
                                        <i className="fa-solid fa-trash"></i>
                                    </button>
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

export default Loans;