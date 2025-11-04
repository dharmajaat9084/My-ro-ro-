import React, { useState, useMemo, useEffect } from 'react';
import { useAppContext } from '../App';
import type { Customer, Payment } from '../types';
import { PaymentStatus } from '../types';
import { MONTHS } from '../constants';
import CustomerForm from './CustomerForm';
import ConfirmationModal from './ConfirmationModal';
import { getDisplayStatus, getStatusForUnpaidMonth, isCustomerOverallOverdue } from '../utils/statusUtils';

type SelectedMonth = { year: number; month: number };

interface PaymentModalProps {
  customer: Customer;
  selectedMonth: SelectedMonth;
  payment: Payment | undefined;
  onClose: () => void;
  onSave: (newStatus: PaymentStatus, notes: string) => Promise<void>;
}

const PaymentModal: React.FC<PaymentModalProps> = ({ selectedMonth, payment, onClose, onSave, customer }) => {
    const [notes, setNotes] = useState(payment?.notes || '');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSaveWrapper = async (newStatus: PaymentStatus) => {
        setIsSubmitting(true);
        try {
            await onSave(newStatus, notes);
            onClose();
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 dark:bg-black dark:bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-full max-w-lg shadow-lg rounded-md bg-white dark:bg-gray-800 dark:border-gray-700">
                <h3 className="text-lg font-medium leading-6 text-gray-900 dark:text-white">
                    Log Payment for {MONTHS[selectedMonth.month]} {selectedMonth.year}
                </h3>
                <div className="mt-2">
                    <p className="text-sm text-gray-500 dark:text-gray-400">Customer: {customer.name}</p>
                </div>
                <div className="mt-4">
                    <label htmlFor="notes" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Payment Notes</label>
                    <textarea
                        id="notes"
                        rows={3}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                        placeholder="e.g., Paid via cash, received late..."
                    ></textarea>
                </div>
                <div className="mt-5 sm:mt-6 sm:grid sm:grid-flow-row-dense sm:grid-cols-2 sm:gap-3">
                    <button
                        type="button"
                        disabled={isSubmitting}
                        className="inline-flex w-full justify-center rounded-md bg-green-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 sm:col-start-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={() => handleSaveWrapper(PaymentStatus.Paid)}
                    >
                        {isSubmitting ? 'Saving...' : 'Confirm Payment Received'}
                    </button>
                    <button
                        type="button"
                        disabled={isSubmitting}
                        className="mt-3 inline-flex w-full justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:col-start-1 sm:mt-0 dark:bg-gray-600 dark:text-gray-200 dark:ring-gray-500 dark:hover:bg-gray-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={onClose}
                    >
                        Cancel
                    </button>
                </div>
                 {payment?.status === PaymentStatus.Paid && (
                    <div className="mt-4">
                         <button
                            type="button"
                            disabled={isSubmitting}
                            className="inline-flex w-full justify-center rounded-md bg-red-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            onClick={() => handleSaveWrapper(PaymentStatus.Pending)}
                        >
                            {isSubmitting ? 'Saving...' : 'Mark as Unpaid / Revert'}
                        </button>
                    </div>
                 )}
            </div>
        </div>
    );
};

const CustomerProfile: React.FC<{ customerId: string }> = ({ customerId }) => {
  const { customers, updateCustomer, deleteCustomer, setView } = useAppContext();
  const customer = useMemo(() => customers.find(c => c.id === customerId), [customers, customerId]);
  
  const [year, setYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<SelectedMonth | null>(null);
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [multiSelectedMonths, setMultiSelectedMonths] = useState<SelectedMonth[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSubmittingDelete, setIsSubmittingDelete] = useState(false);
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  const [isTogglingReminder, setIsTogglingReminder] = useState(false);
  const [updatingMonths, setUpdatingMonths] = useState<string[]>([]);
  
  const installationDate = useMemo(() => new Date(customer?.installationDate || Date.now()), [customer]);
  
  // Bug Fix: When the year changes, exit bulk edit mode and clear selections
  // to prevent accidental updates on non-visible months.
  useEffect(() => {
    setIsMultiSelectMode(false);
    setMultiSelectedMonths([]);
  }, [year]);

  const isOverallOverdue = useMemo(() => {
    if (!customer) return false;
    return isCustomerOverallOverdue(customer);
  }, [customer]);


   const paymentSummary = useMemo(() => {
        if (!customer) return { paid: 0, due: 0, paidMonths: 0, overdueMonths: 0 };
        
        let paid = 0;
        let due = 0;
        let paidMonths = 0;
        let overdueMonths = 0;
        
        for (let month = 0; month < 12; month++) {
            const isBeforeInstall = year < installationDate.getFullYear() || (year === installationDate.getFullYear() && month < installationDate.getMonth());
            if (isBeforeInstall) continue;

            const { status, payment } = getDisplayStatus(year, month, customer);
            
            if (status === PaymentStatus.Paid && payment) {
                paid += payment.amount || customer.monthlyRent;
                paidMonths++;
            } else if (status === PaymentStatus.Overdue || status === PaymentStatus.Pending) {
                due += customer.monthlyRent;
                if (status === PaymentStatus.Overdue) {
                     overdueMonths++;
                }
            }
        }
        return { paid, due, paidMonths, overdueMonths };
    }, [customer, year, installationDate]);

  const paymentHistory = useMemo(() => {
    if (!customer) return [];
    return customer.payments
        .filter(p => p.status === PaymentStatus.Paid && p.paymentDate)
        .sort((a, b) => new Date(b.paymentDate!).getTime() - new Date(a.paymentDate!).getTime());
  }, [customer]);


  if (!customer) {
    return <div className="text-center text-gray-500 dark:text-gray-400">Customer not found.</div>;
  }
  
  const handlePaymentUpdate = async (newStatus: PaymentStatus, notes: string) => {
    if (!selectedMonth) return;
    
    const monthKey = `${selectedMonth.year}-${selectedMonth.month}`;
    setUpdatingMonths(prev => [...prev, monthKey]);
    
    const newPayments = [...customer.payments];
    const paymentIndex = newPayments.findIndex(p => p.year === selectedMonth.year && p.month === selectedMonth.month);
    const isPaying = newStatus === PaymentStatus.Paid;

    const finalStatus = isPaying ? newStatus : getStatusForUnpaidMonth(selectedMonth.year, selectedMonth.month);

    if (paymentIndex !== -1) {
        const updatedPayment = { ...newPayments[paymentIndex], status: finalStatus, notes };
        if (isPaying) {
            updatedPayment.paymentDate = new Date().toISOString();
            updatedPayment.amount = customer.monthlyRent;
        } else {
            delete updatedPayment.paymentDate;
            delete updatedPayment.amount;
        }
        newPayments[paymentIndex] = updatedPayment;
    } else {
        const newPayment: Payment = {
            year: selectedMonth.year,
            month: selectedMonth.month,
            status: finalStatus,
            notes: notes,
        };
        if (isPaying) {
            newPayment.paymentDate = new Date().toISOString();
            newPayment.amount = customer.monthlyRent;
        }
        newPayments.push(newPayment);
    }
    
    try {
        await updateCustomer({ ...customer, payments: newPayments });
    } catch (err) {
        console.error("Failed to update payment status:", err);
        alert("Failed to save payment. Please check your connection and try again.");
    } finally {
        setUpdatingMonths(prev => prev.filter(key => key !== monthKey));
    }
  };

  const handleDelete = async () => {
    setIsSubmittingDelete(true);
    try {
      await deleteCustomer(customerId);
      setView({ page: 'customers' });
    } catch (err) {
      console.error("Failed to delete customer:", err);
      alert("Failed to delete customer. Please check your connection and try again.");
      setIsSubmittingDelete(false);
      setIsDeleting(false);
    }
  };

  const handleToggleReminder = async (enabled: boolean) => {
    setIsTogglingReminder(true);
    try {
        await updateCustomer({ ...customer, enableMonthlyReminder: enabled });
    } catch(err) {
        console.error("Failed to update reminder setting:", err);
        alert("Failed to save setting. Please check your connection and try again.");
    } finally {
        setIsTogglingReminder(false);
    }
  };
  
  const handleBulkUpdate = async (newStatus: PaymentStatus) => {
    if (multiSelectedMonths.length === 0) return;
    
    setIsBulkUpdating(true);
    let newPayments = [...customer.payments];
    const monthKeysToUpdate = multiSelectedMonths.map(m => `${m.year}-${m.month}`);
    setUpdatingMonths(prev => [...prev, ...monthKeysToUpdate]);

    multiSelectedMonths.forEach(selected => {
        const paymentIndex = newPayments.findIndex(p => p.year === selected.year && p.month === selected.month);
        const isPaying = newStatus === PaymentStatus.Paid;
        const note = isPaying ? `Bulk updated on ${new Date().toLocaleDateString()}` : '';
        
        const finalStatus = isPaying ? newStatus : getStatusForUnpaidMonth(selected.year, selected.month);

        if (paymentIndex !== -1) {
            const existingPayment = newPayments[paymentIndex];
            const existingNote = existingPayment.notes;
            const updatedPayment = {
                ...existingPayment,
                status: finalStatus,
                notes: isPaying ? (existingNote ? `${existingNote}\n${note}` : note) : existingNote,
            };
            if (isPaying) {
                updatedPayment.paymentDate = new Date().toISOString();
                updatedPayment.amount = customer.monthlyRent;
            } else {
                delete updatedPayment.paymentDate;
                delete updatedPayment.amount;
            }
            newPayments[paymentIndex] = updatedPayment;
        } else {
            const newPayment: Payment = {
                year: selected.year,
                month: selected.month,
                status: finalStatus,
                notes: isPaying ? note : '',
            };
            if (isPaying) {
                newPayment.paymentDate = new Date().toISOString();
                newPayment.amount = customer.monthlyRent;
            }
            newPayments.push(newPayment);
        }
    });

    try {
        await updateCustomer({ ...customer, payments: newPayments });
        setIsMultiSelectMode(false);
        setMultiSelectedMonths([]);
    } catch(err) {
        console.error("Failed to perform bulk update:", err);
        alert("Failed to save bulk changes. Please check your connection and try again.");
    } finally {
        setIsBulkUpdating(false);
        setUpdatingMonths(prev => prev.filter(key => !monthKeysToUpdate.includes(key)));
    }
  };
  
  const isMonthSelected = (year: number, month: number) => multiSelectedMonths.some(m => m.year === year && m.month === month);
  
  const toggleMultiSelectMonth = (year: number, month: number) => {
    setMultiSelectedMonths(prev => {
      const index = prev.findIndex(m => m.year === year && m.month === month);
      return index > -1 ? [...prev.slice(0, index), ...prev.slice(index + 1)] : [...prev, { year, month }];
    });
  };

  const handleSelectAll = () => {
    const allMonths: SelectedMonth[] = [];
    for (let month = 0; month < 12; month++) {
        const isBeforeInstall = year < installationDate.getFullYear() || (year === installationDate.getFullYear() && month < installationDate.getMonth());
        if (!isBeforeInstall) {
            allMonths.push({ year, month });
        }
    }
    setMultiSelectedMonths(allMonths);
  };

  return (
    <div className="space-y-6">
      {/* Modals */}
      {selectedMonth && <PaymentModal customer={customer} selectedMonth={selectedMonth} payment={customer.payments.find(p => p.year === selectedMonth.year && p.month === selectedMonth.month)} onClose={() => setSelectedMonth(null)} onSave={handlePaymentUpdate} />}
      {isEditing && <CustomerForm customerToEdit={customer} onClose={() => setIsEditing(false)} />}
      <ConfirmationModal isOpen={isDeleting} title="Delete Customer" message={`Are you sure you want to permanently delete ${customer.name}? This action cannot be undone.`} onConfirm={handleDelete} onCancel={() => setIsDeleting(false)} confirmText="Delete" isSubmitting={isSubmittingDelete} confirmButtonVariant="danger" />

      {/* Header */}
        <div>
            <button onClick={() => setView({ page: 'customers' })} className="text-sm text-primary-600 dark:text-primary-400 hover:underline mb-4 inline-flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                Back to Customers
            </button>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex-1 min-w-0 flex items-center gap-3">
                     <span className={`h-12 w-12 rounded-full flex items-center justify-center text-white text-xl font-bold bg-primary-500`}>{customer.serialNumber}</span>
                     <div>
                        <h1 className="text-2xl font-bold leading-7 text-gray-900 dark:text-white sm:text-3xl sm:truncate">{customer.name}</h1>
                        <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium mt-1 ${isOverallOverdue ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300' : 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300'}`}>
                            {isOverallOverdue ? 'Overdue' : 'Active'}
                        </span>
                     </div>
                </div>
                <div className="flex flex-shrink-0 space-x-2">
                    <button onClick={() => setIsEditing(true)} className="inline-flex items-center justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-200 dark:ring-gray-600 dark:hover:bg-gray-600">Edit</button>
                    <button onClick={() => setIsDeleting(true)} className="inline-flex items-center justify-center rounded-md bg-red-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-700">Delete</button>
                </div>
            </div>
        </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 lg:gap-8">
        {/* Left Column */}
        <div className="lg:col-span-1 space-y-6">
             <div className="bg-white p-6 rounded-lg shadow-md dark:bg-gray-800">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Customer Details</h2>
                <div className="space-y-4">
                    {/* Contact Info */}
                    <div>
                        <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Mobile</h3>
                        <div className="flex items-center justify-between mt-1">
                            <p className="font-semibold text-gray-900 dark:text-white">{customer.mobile}</p>
                            <div className="flex items-center space-x-1">
                                <a href={`tel:${customer.mobile}`} className="p-2 rounded-full text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700" aria-label="Call"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" /></svg></a>
                                <a href={`https://wa.me/${customer.mobile.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="p-2 rounded-full text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700" aria-label="WhatsApp"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.894 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.886-.001 2.269.655 4.505 1.905 6.344l-1.213 4.439 4.632-1.219z"/></svg></a>
                            </div>
                        </div>
                    </div>
                    <div>
                        <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Address</h3>
                        <p className="mt-1 font-semibold text-gray-900 dark:text-white">{customer.address}</p>
                    </div>
                     {/* Service Details */}
                    <div>
                        <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Installation Date</h3>
                        <p className="mt-1 font-semibold text-gray-900 dark:text-white">{installationDate.toLocaleDateString()}</p>
                    </div>
                    <div>
                        <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Monthly Rent</h3>
                        <p className="mt-1 font-semibold text-gray-900 dark:text-white">₹{customer.monthlyRent.toLocaleString()}</p>
                    </div>
                    <div>
                        <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Monthly Reminder</h3>
                        <div className="flex items-center mt-2"><button type="button" onClick={() => handleToggleReminder(!customer.enableMonthlyReminder)} disabled={isTogglingReminder} className={`${customer.enableMonthlyReminder ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-600'} relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-600 focus:ring-offset-2 dark:focus:ring-offset-gray-800 disabled:opacity-50`} role="switch" aria-checked={customer.enableMonthlyReminder ?? false}><span aria-hidden="true" className={`${customer.enableMonthlyReminder ? 'translate-x-5' : 'translate-x-0'} pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}/>
                        </button><span className="ml-3 text-sm text-gray-600 dark:text-gray-300">{isTogglingReminder ? 'Saving...' : (customer.enableMonthlyReminder ? 'Enabled' : 'Disabled')}</span></div>
                    </div>
                </div>
            </div>
             <div className="bg-white p-6 rounded-lg shadow-md dark:bg-gray-800">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Payment Summary ({year})</h2>
                <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-green-50 dark:bg-green-900/50 rounded-lg">
                        <p className="text-sm font-medium text-green-700 dark:text-green-300">Total Paid</p>
                        <p className="mt-1 text-2xl font-bold text-green-900 dark:text-green-100">₹{paymentSummary.paid.toLocaleString()}</p>
                    </div>
                    <div className="p-4 bg-red-50 dark:bg-red-900/50 rounded-lg">
                        <p className="text-sm font-medium text-red-700 dark:text-red-300">Total Due</p>
                        <p className="mt-1 text-2xl font-bold text-red-900 dark:text-red-100">₹{paymentSummary.due.toLocaleString()}</p>
                    </div>
                    <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Paid Months</p>
                        <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">{paymentSummary.paidMonths} <span className="text-sm font-medium text-gray-500">/ 12</span></p>
                    </div>
                    <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Overdue Months</p>
                        <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">{paymentSummary.overdueMonths}</p>
                    </div>
                </div>
            </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-6 rounded-lg shadow-md dark:bg-gray-800">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">Payment Calendar</h2>
                     <div className="flex items-center space-x-2 mt-4 sm:mt-0">
                        <button onClick={() => setYear(y => y - 1)} className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="Previous year">
                            <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                        </button>
                        <span className="text-lg font-semibold w-24 text-center">{year}</span>
                        <button onClick={() => setYear(y => y + 1)} className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="Next year">
                            <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                        </button>
                    </div>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    {!isMultiSelectMode ? (
                        <button onClick={() => setIsMultiSelectMode(true)} className="w-full sm:w-auto rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-200 dark:ring-gray-600 dark:hover:bg-gray-600">
                            Bulk Edit Months...
                        </button>
                    ) : (
                        <div className="p-3 bg-primary-50 dark:bg-primary-900/20 rounded-lg space-y-3">
                            <div className="flex justify-between items-center flex-wrap gap-2">
                                 <p className="font-semibold text-primary-800 dark:text-primary-200">Bulk Edit Mode</p>
                                 <div className="space-x-2">
                                    <button onClick={handleSelectAll} className="text-sm font-medium text-primary-600 hover:underline">Select All</button>
                                    <button onClick={() => setMultiSelectedMonths([])} className="text-sm font-medium text-gray-600 hover:underline">Clear</button>
                                    <button onClick={() => {setIsMultiSelectMode(false); setMultiSelectedMonths([]);}} className="text-sm font-medium text-gray-700 dark:text-gray-300 hover:underline">Done</button>
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <button onClick={() => handleBulkUpdate(PaymentStatus.Paid)} disabled={multiSelectedMonths.length === 0 || isBulkUpdating} className="flex-1 px-3 py-1.5 text-sm font-semibold text-white bg-green-600 rounded-md shadow-sm hover:bg-green-700 disabled:opacity-50">Mark as Paid ({multiSelectedMonths.length})</button>
                                <button onClick={() => handleBulkUpdate(PaymentStatus.Pending)} disabled={multiSelectedMonths.length === 0 || isBulkUpdating} className="flex-1 px-3 py-1.5 text-sm font-semibold text-white bg-red-600 rounded-md shadow-sm hover:bg-red-700 disabled:opacity-50">Mark as Unpaid ({multiSelectedMonths.length})</button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {MONTHS.map((monthName, monthIndex) => {
                    const isBeforeInstall = year < installationDate.getFullYear() || (year === installationDate.getFullYear() && monthIndex < installationDate.getMonth());
                    const { status, payment } = getDisplayStatus(year, monthIndex, customer);
                    const monthKey = `${year}-${monthIndex}`;
                    const isUpdating = updatingMonths.includes(monthKey);
                    
                    let statusColor = '';
                    let textColor = '';

                    if (isBeforeInstall) {
                        statusColor = 'bg-gray-200 dark:bg-gray-800 opacity-50 cursor-not-allowed';
                        textColor = 'text-gray-800 dark:text-gray-200';
                    } else {
                        switch (status) {
                            case PaymentStatus.Paid:
                                statusColor = 'bg-green-100 dark:bg-green-900/50';
                                textColor = 'text-green-800 dark:text-green-300';
                                break;
                            case PaymentStatus.Overdue:
                                statusColor = 'bg-red-100 dark:bg-red-900/50';
                                textColor = 'text-red-800 dark:text-red-300';
                                break;
                            case PaymentStatus.Pending:
                                statusColor = 'bg-yellow-100 dark:bg-yellow-900/50';
                                textColor = 'text-yellow-800 dark:text-yellow-300';
                                break;
                            case 'Upcoming':
                                statusColor = 'bg-gray-100 dark:bg-gray-700';
                                textColor = 'text-gray-500 dark:text-gray-400';
                                break;
                        }
                    }

                    const isSelected = isMonthSelected(year, monthIndex);
                    const isCurrentMonth = new Date().getFullYear() === year && new Date().getMonth() === monthIndex;

                    return (
                    <div
                        key={monthIndex}
                        onClick={() => !isBeforeInstall && !isUpdating && (isMultiSelectMode ? toggleMultiSelectMonth(year, monthIndex) : setSelectedMonth({ year, month: monthIndex }))}
                        className={`relative p-3 rounded-lg text-center transition-transform transform ${!isBeforeInstall && 'hover:scale-105'} ${statusColor} ${(!isBeforeInstall && !isUpdating) ? 'cursor-pointer' : ''} ${isCurrentMonth ? 'ring-2 ring-primary-500' : ''} ${isSelected ? 'ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-gray-800' : ''} ${isUpdating ? 'animate-pulse cursor-wait' : ''}`}
                    >
                        {isMultiSelectMode && !isBeforeInstall && <input type="checkbox" checked={isSelected} readOnly className="absolute top-2 left-2 h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-600"/>}
                        <p className={`font-semibold ${textColor}`}>{monthName}</p>
                        <p className={`text-xs mt-1 font-medium uppercase tracking-wider ${textColor}`}>{isBeforeInstall ? 'N/A' : (isUpdating ? 'Saving...' : status)}</p>
                        {payment?.paymentDate && <p className={`text-xs mt-1 ${textColor} opacity-80`}>{new Date(payment.paymentDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>}
                    </div>
                    );
                })}
                </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md dark:bg-gray-800">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Payment History</h2>
                <div className="mt-4">
                    {paymentHistory.length > 0 ? (
                        <ul role="list" className="divide-y divide-gray-200 dark:divide-gray-700 max-h-96 overflow-y-auto pr-2">
                            {paymentHistory.map((payment) => (
                                <li key={`${payment.year}-${payment.month}`} className="py-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                                                Payment for {MONTHS[payment.month]} {payment.year}
                                            </p>
                                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                                Paid on: {new Date(payment.paymentDate!).toLocaleDateString('en-IN')}
                                            </p>
                                        </div>
                                        <p className="text-sm font-semibold text-green-600 dark:text-green-400">
                                            ₹{(payment.amount ?? customer.monthlyRent).toLocaleString()}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-center text-gray-500 py-4 dark:text-gray-400">
                            No payment history found.
                        </p>
                    )}
                </div>
            </div>

        </div>
      </div>
    </div>
  );
};

export default CustomerProfile;
