import { PaymentStatus } from '../types';
import type { Customer, Payment } from '../types';

export type DisplayStatus = PaymentStatus | 'Upcoming';

/**
 * Gets a Date object representing the start of today in UTC.
 * This is crucial for consistent date comparisons across timezones.
 */
const getTodayUTC = (): Date => {
    const today = new Date();
    return new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
};

/**
 * Determines the status of an unpaid month ('Overdue', 'Pending', or 'Upcoming').
 * @param year The year of the payment.
 * @param month The month of the payment (0-11).
 * @returns The calculated payment status.
 */
export const getStatusForUnpaidMonth = (year: number, month: number): PaymentStatus => {
    const todayUTC = getTodayUTC();
    const currentYearUTC = todayUTC.getUTCFullYear();
    const currentMonthUTC = todayUTC.getUTCMonth();
    
    const monthDate = new Date(Date.UTC(year, month));

    // If the month is in the future relative to UTC, it's 'Pending' for storage purposes.
    // The UI will interpret it as 'Upcoming'
    if (monthDate.getTime() >= new Date(Date.UTC(currentYearUTC, currentMonthUTC)).getTime()) {
        return PaymentStatus.Pending;
    }
    
    // Determine the cutoff for "Pending": the single month immediately preceding the current one.
    let pendingYear = currentYearUTC;
    let pendingMonth = currentMonthUTC - 1;
    if (pendingMonth < 0) {
        pendingMonth = 11;
        pendingYear--;
    }

    if (year === pendingYear && month === pendingMonth) {
        return PaymentStatus.Pending;
    }

    // Any other past month is Overdue.
    return PaymentStatus.Overdue;
};


/**
 * Determines the display status of a given month for a customer.
 * @param year The year to check.
 * @param month The month to check (0-11).
 * @param customer The customer object.
 * @returns An object containing the display status and the corresponding payment record, if any.
 */
export const getDisplayStatus = (year: number, month: number, customer: Customer): { status: DisplayStatus; payment: Payment | undefined } => {
    // Treat all months before 2025 as paid.
    if (year < 2025) {
        const payment = customer.payments.find(p => p.year === year && p.month === month);
        return { status: PaymentStatus.Paid, payment };
    }

    const payment = customer.payments.find(p => p.year === year && p.month === month);

    if (payment?.status === PaymentStatus.Paid) {
        return { status: PaymentStatus.Paid, payment };
    }

    const todayUTC = getTodayUTC();
    const currentYearUTC = todayUTC.getUTCFullYear();
    const currentMonthUTC = todayUTC.getUTCMonth();
    
    const monthDate = new Date(Date.UTC(year, month));

    // Check if the month is in the future or the current month
    if (monthDate.getTime() >= new Date(Date.UTC(currentYearUTC, currentMonthUTC)).getTime()) {
        return { status: 'Upcoming', payment };
    }

    // Determine the cutoff for "Pending": the single month immediately preceding the current one.
    let pendingYear = currentYearUTC;
    let pendingMonth = currentMonthUTC - 1;
    if (pendingMonth < 0) {
        pendingMonth = 11;
        pendingYear--;
    }

    if (year === pendingYear && month === pendingMonth) {
        return { status: PaymentStatus.Pending, payment };
    }

    // Any other past, unpaid month is Overdue.
    return { status: PaymentStatus.Overdue, payment };
};

/**
 * An optimized function to efficiently check if a customer has any overdue payments.
 * It checks all months from installation (or 2025, whichever is later) until last month.
 * @param customer The customer to check.
 * @returns True if the customer has at least one overdue payment, false otherwise.
 */
export const isCustomerOverallOverdue = (customer: Customer): boolean => {
    const paidPayments = new Set<string>();
    customer.payments.forEach(p => {
        if (p.status === PaymentStatus.Paid) {
            paidPayments.add(`${p.year}-${p.month}`);
        }
    });

    const today = new Date();
    const currentYear = today.getUTCFullYear();
    const currentMonth = today.getUTCMonth();

    // Determine the effective start date for checking overdue payments.
    // It should not be earlier than Jan 2025.
    const loopStartDate = new Date(customer.installationDate);
    if (loopStartDate.getUTCFullYear() < 2025) {
      loopStartDate.setUTCFullYear(2025, 0, 1);
    }

    // Loop from the effective start date up to the month *before* the current one.
    for (let year = loopStartDate.getUTCFullYear(); year <= currentYear; year++) {
        const startMonth = (year === loopStartDate.getUTCFullYear()) ? loopStartDate.getUTCMonth() : 0;
        const endMonth = (year === currentYear) ? currentMonth - 1 : 11;

        for (let month = startMonth; month <= endMonth; month++) {
             if (!paidPayments.has(`${year}-${month}`)) {
                return true; // Found an unpaid past month, so they are overdue.
            }
        }
    }

    return false; // No unpaid past months found.
};
