import type { Customer, Reminder, AppSettings } from '../types';
import { PaymentStatus } from '../types';
import { MONTHS, MONTHS_HI } from '../constants';
import { getDisplayStatus } from './statusUtils';

const defaultMessages = {
    overdue: {
        en: `URGENT: Dear {{customerName}}, our records show an outstanding balance on your RO service account. Payments for the following months are overdue: {{monthsList}}. The total amount due is ₹{{totalAmountDue}}. To avoid service interruption, please clear this balance immediately. Pay securely here: {{paymentLink}}. Thank you for your prompt attention.`,
        hi: `अत्यावश्यक: प्रिय {{customerName}}, हमारे रिकॉर्ड आपके आरओ सेवा खाते पर एक बकाया राशि दिखा रहे हैं। निम्नलिखित महीनों के लिए भुगतान अतिदेय हैं: {{monthsListHi}}। कुल देय राशि ₹{{totalAmountDue}} है। सेवा में रुकावट से बचने के लिए, कृपया इस शेष राशि का तुरंत भुगतान करें। यहां सुरक्षित रूप से भुगतान करें: {{paymentLink}}। आपके तत्काल ध्यान के लिए धन्यवाद।`
    },
    monthly: {
        en: `Dear {{customerName}}, this is a friendly reminder for your RO service payment. The rent for {{monthsList}}, amounting to ₹{{totalAmountDue}}, is now due. To ensure uninterrupted service, please complete the payment at your earliest convenience. Pay securely here: {{paymentLink}}. Thank you!`,
        hi: `प्रिय {{customerName}}, यह आपके आरओ सेवा भुगतान के लिए एक विनम्र अनुस्मारक है। {{monthsListHi}} का किराया, ₹{{totalAmountDue}} की राशि, अब देय है। निर्बाध सेवा सुनिश्चित करने के लिए, कृपया जल्द से जल्द भुगतान पूरा करें। यहां सुरक्षित रूप से भुगतान करें: {{paymentLink}}। धन्यवाद!`
    }
};

const replacePlaceholders = (template: string, replacements: Record<string, string | number>): string => {
    let result = template;
    for (const key in replacements) {
        const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
        result = result.replace(regex, String(replacements[key]));
    }
    return result;
};


/**
 * Generates daily payment reminders for all customers.
 * It consolidates overdue and current month payments into a single reminder per customer.
 * @param customers - The array of all customers.
 * @param appSettings - The application settings containing the payment link and custom templates.
 * @returns An array of Reminder objects (without the 'sent' property) for the current day.
 */
export const generateDailyReminders = (customers: Customer[], appSettings: AppSettings): Omit<Reminder, 'sent'>[] => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    const paymentLink = appSettings.paymentLink || '[Your Payment Link - Please configure in Settings]';
    const dailyReminders: Omit<Reminder, 'sent'>[] = [];

    for (const customer of customers) {
        if (!customer.enableMonthlyReminder) {
            continue;
        }
        
        const installationDate = new Date(customer.installationDate);
        const installationDay = installationDate.getDate();
        const currentDay = now.getDate();
        const daysInCurrentMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
        
        let isReminderDay = false;
        if (installationDay > daysInCurrentMonth) {
            // If install day is e.g. 31, but this month only has 30 days, trigger on the 30th.
            isReminderDay = currentDay === daysInCurrentMonth;
        } else {
            isReminderDay = currentDay === installationDay;
        }
        
        // Only generate reminders for a customer on their specific installation day of the month.
        if (!isReminderDay) {
            continue;
        }

        const monthsToRemind: { year: number; month: number }[] = [];
        let hasTrulyOverdue = false;

        // Check every month from installation up to the month *before* the current one.
        for (let year = installationDate.getFullYear(); year <= currentYear; year++) {
            const startMonth = (year === installationDate.getFullYear()) ? installationDate.getMonth() : 0;
            // Check up to the month *before* the current one.
            const endMonth = (year === currentYear) ? currentMonth - 1 : 11;

            for (let month = startMonth; month <= endMonth; month++) {
                const { status } = getDisplayStatus(year, month, customer);
                // On the due date, a previously 'Upcoming' month is now due and should be considered Pending/Overdue.
                if (status === PaymentStatus.Overdue || status === PaymentStatus.Pending || status === 'Upcoming') {
                    monthsToRemind.push({ year, month });
                    if (status === PaymentStatus.Overdue) {
                        hasTrulyOverdue = true;
                    }
                }
            }
        }
        
        if (monthsToRemind.length === 0) {
            continue;
        }
        
        monthsToRemind.sort((a, b) => {
            if (a.year !== b.year) return a.year - b.year;
            return a.month - b.month;
        });

        const totalAmountDue = monthsToRemind.length * customer.monthlyRent;
        const monthsList = monthsToRemind.map(p => `${MONTHS[p.month]} ${p.year}`).join(', ');
        const monthsListHi = monthsToRemind.map(p => `${MONTHS_HI[p.month]} ${p.year}`).join(', ');

        const reminderType: 'Overdue' | 'Monthly' = hasTrulyOverdue ? 'Overdue' : 'Monthly';

        const placeholders = {
            customerName: customer.name,
            monthsList,
            monthsListHi,
            totalAmountDue,
            paymentLink
        };

        const templateEn = reminderType === 'Overdue' 
            ? appSettings.overdueReminderTemplateEn || defaultMessages.overdue.en
            : appSettings.monthlyReminderTemplateEn || defaultMessages.monthly.en;

        const templateHi = reminderType === 'Overdue'
            ? appSettings.overdueReminderTemplateHi || defaultMessages.overdue.hi
            : appSettings.monthlyReminderTemplateHi || defaultMessages.monthly.hi;

        const message = replacePlaceholders(templateEn, placeholders);
        const messageHi = replacePlaceholders(templateHi, placeholders);

        dailyReminders.push({
            id: customer.id, // Use stable customer ID for reminder ID
            customerId: customer.id,
            customerName: customer.name,
            customerMobile: customer.mobile,
            type: reminderType,
            message,
            messageHi,
        });
    }
    
    return dailyReminders;
};