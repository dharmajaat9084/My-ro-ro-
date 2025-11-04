import React from 'react';
import { useAppContext } from '../App';
import type { View } from '../types';

const NavItem: React.FC<{
  view: View;
  currentView: View;
  setView: (view: View) => void;
  icon: React.ReactNode;
  label: string;
}> = ({ view, currentView, setView, icon, label }) => {
  const isActive = currentView.page === view.page;
  const color = isActive ? 'text-primary-600 dark:text-primary-400' : 'text-gray-500 dark:text-gray-400';

  return (
    <button
      onClick={() => setView(view)}
      className={`flex flex-col items-center justify-center w-full pt-2 pb-1 transition-colors duration-200 ${color} hover:text-primary-600 dark:hover:text-primary-400`}
      aria-current={isActive ? 'page' : undefined}
    >
      {icon}
      <span className={`text-xs mt-1 ${isActive ? 'font-bold' : 'font-normal'}`}>{label}</span>
    </button>
  );
};

const DashboardIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
);
const CustomersIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M15 21a6 6 0 00-9-5.197m9 5.197a6 6 0 003.882-1.882M15 21a6 6 0 01-9-5.197" /></svg>
);
const RemindersIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
);
const SettingsIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
);


const BottomNavBar: React.FC = () => {
  const { view, setView } = useAppContext();

  // Don't show nav bar for customer profile view to maximize screen space
  if (view.page === 'profile') {
    return null;
  }
  
  return (
    <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 shadow-[0_-1px_3px_0_rgba(0,0,0,0.1)] z-40">
      <div className="flex justify-around items-center h-full max-w-lg mx-auto">
        <NavItem
          view={{ page: 'dashboard' }}
          currentView={view}
          setView={setView}
          icon={<DashboardIcon />}
          label="Dashboard"
        />
        <NavItem
          view={{ page: 'customers' }}
          currentView={view}
          setView={setView}
          icon={<CustomersIcon />}
          label="Customers"
        />
        <NavItem
          view={{ page: 'reminders' }}
          currentView={view}
          setView={setView}
          icon={<RemindersIcon />}
          label="Reminders"
        />
        <NavItem
          view={{ page: 'settings' }}
          currentView={view}
          setView={setView}
          icon={<SettingsIcon />}
          label="Settings"
        />
      </div>
    </nav>
  );
};

export default BottomNavBar;
