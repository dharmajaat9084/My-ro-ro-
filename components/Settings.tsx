import React from 'react';
import { useAppContext } from '../App';

const Settings: React.FC = () => {
  const { theme, toggleTheme, requestSignOut, isGuestMode, user } = useAppContext();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Settings</h1>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <ul className="divide-y divide-gray-200 dark:divide-gray-700">
          {/* User Info */}
          <li className="px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">Logged In As</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {isGuestMode ? 'Guest' : user?.email || 'User'}
                </p>
              </div>
            </div>
          </li>
          
          {/* Dark Mode Toggle */}
          <li className="px-6 py-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-900 dark:text-white">Dark Mode</p>
              <button
                type="button"
                onClick={toggleTheme}
                className={`${
                  theme === 'dark' ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-600'
                } relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-600 focus:ring-offset-2 dark:focus:ring-offset-gray-800`}
                role="switch"
                aria-checked={theme === 'dark'}
              >
                <span
                  aria-hidden="true"
                  className={`${
                    theme === 'dark' ? 'translate-x-5' : 'translate-x-0'
                  } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
                />
              </button>
            </div>
          </li>

          {/* Sign Out Button */}
          <li className="px-6 py-4">
            <button
              onClick={requestSignOut}
              className="w-full text-left text-sm font-medium text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-500"
            >
              Sign Out
            </button>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default Settings;
