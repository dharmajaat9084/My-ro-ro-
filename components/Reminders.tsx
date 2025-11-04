import React, { useState, useEffect, useMemo, memo } from 'react';
import { useAppContext } from '../App';
import type { Reminder } from '../types';

const ReminderCard: React.FC<{ reminder: Reminder }> = memo(({ reminder }) => {
    const { dismissReminder, toggleReminderSentStatus } = useAppContext();
    const [copySuccess, setCopySuccess] = useState(false);
    const [selectedLanguage, setSelectedLanguage] = useState<'en' | 'hi'>('en');

    const message = selectedLanguage === 'en' ? reminder.message : reminder.messageHi;
    const isOverdue = reminder.type === 'Overdue';

    const handleSendWhatsApp = () => {
        const encodedMessage = encodeURIComponent(message);
        const cleanMobile = reminder.customerMobile.replace(/[^0-9]/g, '');
        const whatsappNumber = cleanMobile.length === 10 ? `91${cleanMobile}` : cleanMobile;
        window.open(`https://wa.me/${whatsappNumber}?text=${encodedMessage}`, '_blank');
    };

    const handleSendSms = () => {
        const encodedMessage = encodeURIComponent(message);
        const cleanMobile = reminder.customerMobile.replace(/[^0-9]/g, '');
        window.open(`sms:${cleanMobile}?body=${encodedMessage}`, '_blank');
    };

    const handleCopyToClipboard = () => {
        navigator.clipboard.writeText(message).then(() => {
            setCopySuccess(true);
            setTimeout(() => setCopySuccess(false), 2000);
        }).catch(err => {
            console.error('Failed to copy text: ', err);
            alert('Failed to copy message.');
        });
    };

    return (
        <li className="p-4 sm:p-6">
            <div className="flex items-start justify-between">
                <div>
                    <div className="flex items-center gap-x-3">
                       <p className="text-sm font-semibold text-gray-900 dark:text-white">{reminder.customerName}</p>
                        <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${
                            isOverdue 
                                ? 'bg-red-50 text-red-700 ring-red-600/10 dark:bg-red-500/10 dark:text-red-400 dark:ring-red-500/20' 
                                : 'bg-yellow-50 text-yellow-800 ring-yellow-600/20 dark:bg-yellow-500/10 dark:text-yellow-500 dark:ring-yellow-500/20'
                            }`
                        }>
                            {reminder.type}
                        </span>
                    </div>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{reminder.customerMobile}</p>
                </div>
                <div className="flex items-center gap-x-2">
                    {reminder.sent ? (
                         <button onClick={() => toggleReminderSentStatus(reminder.id)} className="text-sm font-medium text-yellow-600 hover:text-yellow-500 dark:text-yellow-400 dark:hover:text-yellow-300">Mark as Unsent</button>
                    ) : (
                         <button onClick={() => toggleReminderSentStatus(reminder.id)} className="text-sm font-medium text-green-600 hover:text-green-500 dark:text-green-400 dark:hover:text-green-300">Mark as Sent</button>
                    )}
                    <button onClick={() => dismissReminder(reminder.id)} className="text-gray-400 hover:text-red-600 p-1 rounded-full dark:hover:text-red-400" aria-label="Dismiss reminder">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                    </button>
                </div>
            </div>
            <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-900 rounded-md">
                <div className="flex justify-end mb-2">
                    <span className="isolate inline-flex rounded-md shadow-sm">
                        <button type="button" onClick={() => setSelectedLanguage('en')} className={`relative inline-flex items-center rounded-l-md px-2 py-1 text-xs font-semibold ${selectedLanguage === 'en' ? 'bg-primary-600 text-white' : 'bg-white text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-200 dark:ring-gray-600 dark:hover:bg-gray-600'}`}>English</button>
                        <button type="button" onClick={() => setSelectedLanguage('hi')} className={`relative -ml-px inline-flex items-center rounded-r-md px-2 py-1 text-xs font-semibold ${selectedLanguage === 'hi' ? 'bg-primary-600 text-white' : 'bg-white text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-200 dark:ring-gray-600 dark:hover:bg-gray-600'}`}>Hindi</button>
                    </span>
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{message}</p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
                <button onClick={handleSendWhatsApp} className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-x-1.5 rounded-md bg-green-500 px-2.5 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-green-600">WhatsApp</button>
                <button onClick={handleSendSms} className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-x-1.5 rounded-md bg-blue-500 px-2.5 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-600">SMS</button>
                <button onClick={handleCopyToClipboard} className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-x-1.5 rounded-md bg-gray-200 px-2.5 py-1.5 text-sm font-semibold text-gray-800 shadow-sm hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">{copySuccess ? 'Copied!' : 'Copy'}</button>
            </div>
        </li>
    );
});
ReminderCard.displayName = 'ReminderCard';

const ReminderListSection: React.FC<{ title: string; reminders: Reminder[]; onMarkAllSent?: () => void }> = memo(({ title, reminders, onMarkAllSent }) => {
    const [isOpen, setIsOpen] = useState(true);

    if (reminders.length === 0) {
        return null;
    }
    
    return (
        <div className="bg-white shadow-md rounded-lg dark:bg-gray-800">
            <div className="px-4 py-4 sm:px-6 border-b border-gray-200 dark:border-gray-700">
                <div className="flex justify-between items-center">
                    <button onClick={() => setIsOpen(!isOpen)} className="flex items-center gap-x-2 text-left" aria-expanded={isOpen}>
                        <h2 className="text-lg font-medium text-gray-900 dark:text-white">{title} ({reminders.length})</h2>
                        <svg className={`w-5 h-5 text-gray-500 dark:text-gray-400 transform transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                    </button>
                    {onMarkAllSent && (
                        <button onClick={onMarkAllSent} className="text-sm font-semibold text-primary-600 hover:text-primary-500 dark:text-primary-400 dark:hover:text-primary-300">Mark All as Sent</button>
                    )}
                </div>
            </div>
            {isOpen && (
                <ul role="list" className="divide-y divide-gray-200 dark:divide-gray-700">
                    {reminders.map(reminder => <ReminderCard key={reminder.id} reminder={reminder} />)}
                </ul>
            )}
        </div>
    );
});
ReminderListSection.displayName = 'ReminderListSection';


const Reminders: React.FC = () => {
    const { appSettings, setAppSettings, dailyReminders, forceReminderGeneration, markAllRemindersAsSent } = useAppContext();
    const [settings, setSettings] = useState({
        paymentLink: '',
        monthlyReminderTemplateEn: '',
        monthlyReminderTemplateHi: '',
        overdueReminderTemplateEn: '',
        overdueReminderTemplateHi: ''
    });
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        setSettings({
            paymentLink: appSettings.paymentLink || '',
            monthlyReminderTemplateEn: appSettings.monthlyReminderTemplateEn || '',
            monthlyReminderTemplateHi: appSettings.monthlyReminderTemplateHi || '',
            overdueReminderTemplateEn: appSettings.overdueReminderTemplateEn || '',
            overdueReminderTemplateHi: appSettings.overdueReminderTemplateHi || ''
        });
    }, [appSettings]);
    
    const handleSaveSettings = async () => {
        setIsSaving(true);
        try {
            await setAppSettings(settings);
            alert('Settings saved successfully!');
        } catch (err) {
            // Error is already handled and alerted in the context function
            // We just need to catch the re-thrown error to stop execution here
        } finally {
            setIsSaving(false);
        }
    };
    
    const handleSettingsChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { id, value } = e.target;
        setSettings(prev => ({...prev, [id]: value}));
    };

    const { pendingReminders, sentReminders } = useMemo(() => {
        return {
            pendingReminders: dailyReminders.filter(r => !r.sent),
            sentReminders: dailyReminders.filter(r => r.sent)
        };
    }, [dailyReminders]);

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Daily Reminders</h1>
                    <p className="mt-1 text-gray-600 dark:text-gray-300">
                        Reminders are generated daily. Unsent reminders will persist until sent or dismissed.
                    </p>
                </div>
                 <button
                    onClick={forceReminderGeneration}
                    className="inline-flex items-center gap-x-1.5 rounded-md bg-white px-2.5 py-1.5 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-200 dark:ring-gray-600 dark:hover:bg-gray-600"
                >
                    <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0011.664 0l3.181-3.183m-11.664 0l3.181-3.183a8.25 8.25 0 00-11.664 0l3.181 3.183" /></svg>
                    Refresh
                </button>
            </div>

            {/* Settings Card */}
            <div className="bg-white p-6 rounded-lg shadow-md dark:bg-gray-800">
                <button 
                    onClick={() => setIsSettingsOpen(!isSettingsOpen)} 
                    className="w-full flex justify-between items-center text-left"
                    aria-expanded={isSettingsOpen}
                    aria-controls="settings-panel"
                >
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">Settings & Templates</h2>
                    <svg className={`w-6 h-6 text-gray-600 dark:text-gray-400 transform transition-transform duration-300 ${isSettingsOpen ? 'rotate-180' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                       <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                </button>
                
                <div 
                    id="settings-panel"
                    className={`transition-all duration-500 ease-in-out overflow-hidden ${isSettingsOpen ? 'max-h-[1500px] opacity-100 mt-6 pt-6 border-t border-gray-200 dark:border-gray-700' : 'max-h-0 opacity-0'}`}
                >
                    {/* Settings Form Content */}
                    <div className="space-y-6">
                        <div>
                            <label htmlFor="paymentLink" className="block text-sm font-medium text-gray-700 dark:text-gray-300">UPI / Payment Link</label>
                            <input type="text" id="paymentLink" value={settings.paymentLink} onChange={handleSettingsChange} className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white" placeholder="https://your-payment-link.com" />
                            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">This link will be included in all reminder messages.</p>
                        </div>
                        <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Message Templates</h3>
                            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Customize the reminder messages. If a template is left blank, a default message will be used.</p>
                            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Available placeholders: <code>{'{{customerName}}'}</code>, <code>{'{{monthsList}}'}</code>, <code>{'{{monthsListHi}}'}</code>, <code>{'{{totalAmountDue}}'}</code>, <code>{'{{paymentLink}}'}</code></p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-4">
                                 <h4 className="font-medium text-gray-700 dark:text-gray-300">Monthly Reminder</h4>
                                 <div>
                                    <label htmlFor="monthlyReminderTemplateEn" className="block text-sm font-medium text-gray-700 dark:text-gray-300">English Template</label>
                                    <textarea id="monthlyReminderTemplateEn" rows={4} value={settings.monthlyReminderTemplateEn} onChange={handleSettingsChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white" placeholder="Enter your English monthly reminder template..."></textarea>
                                </div>
                                 <div>
                                    <label htmlFor="monthlyReminderTemplateHi" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Hindi Template</label>
                                    <textarea id="monthlyReminderTemplateHi" rows={4} value={settings.monthlyReminderTemplateHi} onChange={handleSettingsChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white" placeholder="Enter your Hindi monthly reminder template..."></textarea>
                                </div>
                            </div>
                            <div className="space-y-4">
                                 <h4 className="font-medium text-gray-700 dark:text-gray-300">Overdue Reminder</h4>
                                 <div>
                                    <label htmlFor="overdueReminderTemplateEn" className="block text-sm font-medium text-gray-700 dark:text-gray-300">English Template</label>
                                    <textarea id="overdueReminderTemplateEn" rows={4} value={settings.overdueReminderTemplateEn} onChange={handleSettingsChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white" placeholder="Enter your English overdue reminder template..."></textarea>
                                </div>
                                 <div>
                                    <label htmlFor="overdueReminderTemplateHi" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Hindi Template</label>
                                    <textarea id="overdueReminderTemplateHi" rows={4} value={settings.overdueReminderTemplateHi} onChange={handleSettingsChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white" placeholder="Enter your Hindi overdue reminder template..."></textarea>
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-end pt-4 border-t border-gray-200 dark:border-gray-700">
                            <button onClick={handleSaveSettings} disabled={isSaving} className="inline-flex items-center justify-center rounded-md bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:opacity-50 disabled:cursor-not-allowed min-w-[120px]">
                                {isSaving && <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>}
                                {isSaving ? 'Saving...' : 'Save Settings'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Reminders Lists */}
            <div className="space-y-6">
                <ReminderListSection title="Pending Reminders" reminders={pendingReminders} onMarkAllSent={markAllRemindersAsSent} />
                <ReminderListSection title="Sent Reminders" reminders={sentReminders} />

                {dailyReminders.length === 0 && (
                     <div className="text-center py-12 px-4 bg-white dark:bg-gray-800 rounded-lg shadow-md">
                         <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                         <h3 className="mt-2 text-sm font-semibold text-gray-900 dark:text-white">All Clear!</h3>
                         <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">No reminders to send today.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Reminders;