import React, { useState, useEffect, useMemo } from 'react';
import { useAppContext } from '../App';
import type { Customer } from '../types';
import ConfirmationModal from './ConfirmationModal';

interface CustomerFormProps {
  onClose: () => void;
  customerToEdit?: Customer;
}

const CustomerForm: React.FC<CustomerFormProps> = ({ onClose, customerToEdit }) => {
    const { customers, addCustomer, updateCustomer } = useAppContext();
    const [serialNumber, setSerialNumber] = useState('');
    const [name, setName] = useState('');
    const [address, setAddress] = useState('');
    const [mobile, setMobile] = useState('');
    const [installationDate, setInstallationDate] = useState('');
    const [monthlyRent, setMonthlyRent] = useState('');
    const [enableMonthlyReminder, setEnableMonthlyReminder] = useState(false);
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isConfirmingDateChange, setIsConfirmingDateChange] = useState(false);

    const isEditing = !!customerToEdit;
    const originalInstallationDate = useMemo(() => isEditing ? customerToEdit.installationDate.split('T')[0] : null, [customerToEdit, isEditing]);

    useEffect(() => {
        if (isEditing) {
            setSerialNumber(customerToEdit.serialNumber.toString());
            setName(customerToEdit.name);
            setAddress(customerToEdit.address);
            setMobile(customerToEdit.mobile);
            setInstallationDate(customerToEdit.installationDate.split('T')[0]);
            setMonthlyRent(customerToEdit.monthlyRent.toString());
            setEnableMonthlyReminder(customerToEdit.enableMonthlyReminder ?? false);
        } else {
            setInstallationDate(new Date().toISOString().split('T')[0]);
        }
    }, [customerToEdit, isEditing]);
    
    const proceedWithSubmit = async (clearPayments: boolean) => {
        setError('');
        setIsSubmitting(true);
        try {
            const sn = parseInt(serialNumber, 10);
            const rent = parseInt(monthlyRent, 10);

            // CRITICAL FIX: Treat the date string from the form as UTC to prevent timezone shifts.
            const dateAsUTC = new Date(`${installationDate}T00:00:00.000Z`);
            
            if (isEditing) {
                const updatedCustomer: Customer = {
                    ...customerToEdit,
                    serialNumber: sn,
                    name,
                    address,
                    mobile,
                    installationDate: dateAsUTC.toISOString(),
                    monthlyRent: rent,
                    enableMonthlyReminder: enableMonthlyReminder,
                    payments: clearPayments ? [] : customerToEdit.payments,
                };
                await updateCustomer(updatedCustomer);
            } else {
                const newCustomerData: Omit<Customer, 'id'> = {
                    serialNumber: sn,
                    name,
                    address,
                    mobile,
                    installationDate: dateAsUTC.toISOString(),
                    monthlyRent: rent,
                    enableMonthlyReminder: enableMonthlyReminder,
                    payments: [], // Start with a clean payment history
                };
                await addCustomer(newCustomerData);
            }
            onClose();
        } catch (err) {
            console.error("Failed to save customer:", err);
            setError("An unexpected error occurred. Please try again.");
        } finally {
            setIsSubmitting(false);
            setIsConfirmingDateChange(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        const sn = parseInt(serialNumber, 10);
        const rent = parseInt(monthlyRent, 10);

        if (isNaN(sn) || sn <= 0) {
            setError('Serial Number must be a positive number.');
            return;
        }
        
        if (isNaN(rent) || rent < 0) {
            setError('Monthly rent must be a valid number.');
            return;
        }

        if ((!isEditing || sn !== customerToEdit.serialNumber) && customers.some(c => c.serialNumber === sn)) {
            setError('This Serial Number is already in use. Please choose a unique one.');
            return;
        }

        const clearPayments = isEditing && installationDate !== originalInstallationDate;

        if (clearPayments) {
            setIsConfirmingDateChange(true);
        } else {
            proceedWithSubmit(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 dark:bg-black dark:bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <ConfirmationModal
                isOpen={isConfirmingDateChange}
                title="Confirm Installation Date Change"
                message="Changing the installation date will delete all existing payment records for this customer. This action cannot be undone. Are you sure you want to proceed?"
                onConfirm={() => proceedWithSubmit(true)}
                onCancel={() => setIsConfirmingDateChange(false)}
                confirmText="Confirm & Clear Payments"
                isSubmitting={isSubmitting}
                confirmButtonVariant="danger"
            />
            <div className="relative top-10 mx-auto p-5 border w-full max-w-md shadow-lg rounded-md bg-white dark:bg-gray-800 dark:border-gray-700 mb-10">
                <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium leading-6 text-gray-900 dark:text-white">
                        {isEditing ? 'Edit Customer' : 'Add New Customer'}
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>
                {error && <div className="mt-2 text-sm text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/50 p-3 rounded-md">{error}</div>}
                <form onSubmit={handleSubmit} className="mt-4 space-y-4 max-h-[75vh] overflow-y-auto pr-2">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Serial Number</label>
                        <input type="number" value={serialNumber} onChange={e => setSerialNumber(e.target.value)} required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
                        <input type="text" value={name} onChange={e => setName(e.target.value)} required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Address</label>
                        <input type="text" value={address} onChange={e => setAddress(e.target.value)} required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Mobile Number</label>
                        <input type="tel" value={mobile} onChange={e => setMobile(e.target.value)} required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Installation Date</label>
                        <input type="date" value={installationDate} onChange={e => setInstallationDate(e.target.value)} required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:[color-scheme:dark]" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Monthly Rent Amount (₹)</label>
                        <input type="number" value={monthlyRent} onChange={e => setMonthlyRent(e.target.value)} required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                    </div>
                     <div className="relative flex items-start">
                        <div className="flex h-6 items-center">
                          <input
                            id="monthly-reminder"
                            aria-describedby="monthly-reminder-description"
                            name="monthly-reminder"
                            type="checkbox"
                            checked={enableMonthlyReminder}
                            onChange={(e) => setEnableMonthlyReminder(e.target.checked)}
                            className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-600 dark:bg-gray-700 dark:border-gray-600"
                          />
                        </div>
                        <div className="ml-3 text-sm leading-6">
                          <label htmlFor="monthly-reminder" className="font-medium text-gray-900 dark:text-gray-200">
                            Enable Monthly Reminder
                          </label>
                          <p id="monthly-reminder-description" className="text-gray-500 dark:text-gray-400">
                            If checked, a reminder will be generated on the installation day of each month.
                          </p>
                        </div>
                      </div>
                    <div className="pt-4 flex justify-end space-x-2">
                        <button type="button" onClick={onClose} disabled={isSubmitting} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500 disabled:opacity-50 disabled:cursor-not-allowed">Cancel</button>
                        <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 flex items-center justify-center min-w-[120px] disabled:opacity-50 disabled:cursor-not-allowed">
                            {isSubmitting && <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>}
                            {isSubmitting ? 'Saving...' : (isEditing ? 'Save Changes' : 'Save Customer')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CustomerForm;