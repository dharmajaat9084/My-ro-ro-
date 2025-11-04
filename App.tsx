import React, { useState, createContext, useContext, useMemo, useEffect, useCallback, lazy, Suspense } from 'react';
import useLocalStorage from './hooks/useLocalStorage';
import type { Customer, View, AppSettings, Reminder } from './types.ts';
import Login from './components/Login';
import ConfirmationModal from './components/ConfirmationModal';
import { onAuthStateChanged, User, signOut } from 'firebase/auth';
import { auth, db, isFirebaseConfigured } from './firebaseConfig';
import { doc, onSnapshot, setDoc, collection, addDoc, deleteDoc, writeBatch, getDocs, query, orderBy } from 'firebase/firestore';
import { initialCustomers } from './utils/initialData';
import { generateDailyReminders } from './utils/reminderUtils';
import Fuse from 'fuse.js';

// Lazy load components for code splitting and faster initial load
const Dashboard = lazy(() => import('./components/Dashboard'));
const CustomerList = lazy(() => import('./components/CustomerList'));
const CustomerProfile = lazy(() => import('./components/CustomerProfile'));
const Reminders = lazy(() => import('./components/Reminders'));
const Settings = lazy(() => import('./components/Settings'));
const BottomNavBar = lazy(() => import('./components/BottomNavBar'));


const getViewFromPath = (path: string): View => {
    const hash = path.startsWith('#/') ? path.substring(2) : (path.startsWith('#') ? path.substring(1) : '');
    const parts = hash.split('/');

    if (parts[0] === 'customers') {
        return { page: 'customers' };
    }
    if (parts[0] === 'reminders') {
        return { page: 'reminders' };
    }
    if (parts[0] === 'settings') {
        return { page: 'settings' };
    }
    if (parts[0] === 'customer' && parts[1]) {
        return { page: 'profile', customerId: parts[1] };
    }
    return { page: 'dashboard' };
};

const getViewPath = (view: View): string => {
    switch(view.page) {
        case 'dashboard': return '#/';
        case 'customers': return '#/customers';
        case 'reminders': return '#/reminders';
        case 'settings': return '#/settings';
        case 'profile': return `#/customer/${view.customerId}`;
        default: return '#/';
    }
};

interface AppContextType {
  customers: Customer[];
  addCustomer: (customerData: Omit<Customer, 'id'>) => Promise<void>;
  updateCustomer: (customerData: Customer) => Promise<void>;
  deleteCustomer: (customerId: string) => Promise<void>;
  bulkAddCustomers: (newCustomers: Omit<Customer, 'id'>[]) => Promise<void>;
  view: View;
  setView: (view: View) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  appSettings: AppSettings;
  setAppSettings: (settings: AppSettings | ((prev: AppSettings) => AppSettings)) => Promise<void> | void;
  user: User | null;
  isGuestMode: boolean;
  loading: boolean;
  requestSignOut: () => void;
  dailyReminders: Reminder[];
  dismissReminder: (reminderId: string) => void;
  forceReminderGeneration: () => void;
  toggleReminderSentStatus: (reminderId: string) => void;
  markAllRemindersAsSent: () => void;
  performSearch: (term: string) => void;
  clearSearch: () => void;
  searchResults: Customer[] | null;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};

const Header: React.FC = () => {
    const { isGuestMode, view } = useAppContext();
    
    // Hide header on profile page for more vertical space
    if (view.page === 'profile') {
        return null;
    }

    return (
        <header className="bg-white shadow-md dark:bg-gray-800 dark:border-b dark:border-gray-700 sticky top-0 z-30">
            <nav className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <div className="flex items-center">
                        <svg className="h-8 w-8 text-primary-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        <div className="flex items-center ml-2">
                             <span className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white">RO-Track</span>
                             {isGuestMode && <span className="ml-2 text-sm font-normal text-gray-500">(Guest)</span>}
                        </div>
                    </div>
                </div>
            </nav>
        </header>
    );
};

const FirebaseWarningBanner = () => (
    <div className="bg-red-600 text-white text-center p-2 text-sm font-bold">
        Firebase is not configured. Please add your API keys to the <code>firebaseConfig.ts</code> file to enable cloud features.
    </div>
);


const App: React.FC = () => {
  // Global state
  const [view, _setView] = useState<View>({ page: 'dashboard' });
  const [theme, setTheme] = useLocalStorage<'light' | 'dark'>('ro-track-theme', 'light');
  
  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGuestMode, setIsGuestMode] = useState(false);
  const [isConfirmingLogout, setIsConfirmingLogout] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  
  // Data state
  const [firebaseCustomers, setFirebaseCustomers] = useState<Customer[]>([]);
  const [firebaseAppSettings, setFirebaseAppSettings] = useState<AppSettings>({ paymentLink: '' });
  const [localCustomers, setLocalCustomers] = useLocalStorage<Customer[]>('ro-track-customers', initialCustomers);
  const [localAppSettings, setLocalAppSettings] = useLocalStorage<AppSettings>('ro-track-settings', { paymentLink: '' });

  // Search State
  const [searchResults, setSearchResults] = useState<Customer[] | null>(null);
  
  // Reminder generation state (offline only)
  const [localReminderState, setLocalReminderState] = useLocalStorage<{ date: string; sentIds: string[]; dismissedIds: string[] }>('ro-track-reminders', { date: '', sentIds: [], dismissedIds: [] });
  
  const customers = useMemo(() => isGuestMode ? localCustomers : firebaseCustomers, [isGuestMode, localCustomers, firebaseCustomers]);
  const appSettings = useMemo(() => isGuestMode ? localAppSettings : firebaseAppSettings, [isGuestMode, localAppSettings, firebaseAppSettings]);
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  
  const setView = useCallback((newView: View) => {
    const path = getViewPath(newView);
    if (window.location.hash !== path) {
        window.location.hash = path.substring(1);
    }
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const handleHashChange = () => _setView(getViewFromPath(window.location.hash));
    window.addEventListener('hashchange', handleHashChange);
    handleHashChange();
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const clearSearch = useCallback(() => {
    setSearchResults(null);
  }, []);

  const addCustomer = useCallback(async (customerData: Omit<Customer, 'id'>) => {
    if (isGuestMode) {
      const newCustomer = { ...customerData, id: crypto.randomUUID() };
      setLocalCustomers(prev => [...prev, newCustomer].sort((a, b) => a.serialNumber - b.serialNumber));
    } else if (user) {
       try {
         const docRef = await addDoc(collection(db, 'users', user.uid, 'customers'), customerData);
         const newCustomer = { ...customerData, id: docRef.id };
         setFirebaseCustomers(prev => [...prev, newCustomer].sort((a,b) => a.serialNumber - b.serialNumber));
       } catch (error) {
         console.error("Failed to add customer:", error);
         alert("Failed to add customer. Please check your internet connection and try again.");
       }
    }
    clearSearch();
  }, [isGuestMode, user, setLocalCustomers, clearSearch]);

  const updateCustomer = useCallback(async (customerData: Customer) => {
    const oldCustomers = customers;
    if (isGuestMode) {
      setLocalCustomers(prev => prev.map(c => c.id === customerData.id ? customerData : c).sort((a, b) => a.serialNumber - b.serialNumber));
    } else if (user) {
      setFirebaseCustomers(prev => prev.map(c => c.id === customerData.id ? customerData : c).sort((a, b) => a.serialNumber - b.serialNumber));
      try {
        const customerRef = doc(db, 'users', user.uid, 'customers', customerData.id);
        await setDoc(customerRef, customerData, { merge: true });
      } catch (error) {
        setFirebaseCustomers(oldCustomers); // Rollback on error
        console.error("Failed to update customer:", error);
        alert("Failed to save changes. Please check your internet connection and try again.");
      }
    }
    clearSearch();
  }, [isGuestMode, user, setLocalCustomers, clearSearch, customers]);

  const deleteCustomer = useCallback(async (customerId: string) => {
    const oldCustomers = customers;
    if (isGuestMode) {
      setLocalCustomers(prev => prev.filter(c => c.id !== customerId));
    } else if (user) {
      setFirebaseCustomers(prev => prev.filter(c => c.id !== customerId));
      try {
        const customerRef = doc(db, 'users', user.uid, 'customers', customerId);
        await deleteDoc(customerRef);
      } catch (error) {
        setFirebaseCustomers(oldCustomers); // Rollback on error
        console.error("Failed to delete customer:", error);
        alert("Failed to delete customer. Please check your internet connection and try again.");
      }
    }
    clearSearch();
  }, [isGuestMode, user, setLocalCustomers, clearSearch, customers]);

  const loadAllCustomers = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    clearSearch();
    try {
        const customersColRef = collection(db, 'users', user.uid, 'customers');
        const allCustomersQuery = query(customersColRef, orderBy('serialNumber'));
        const documentSnapshots = await getDocs(allCustomersQuery);
        
        const allCustomers = documentSnapshots.docs.map(d => ({ ...d.data(), id: d.id } as Customer));
        setFirebaseCustomers(allCustomers);
    } catch (error) {
        console.error("Failed to load all customers:", error);
    } finally {
        setLoading(false);
    }
  }, [user, clearSearch]);

  const bulkAddCustomers = useCallback(async (newCustomers: Omit<Customer, 'id'>[]) => {
    if (isGuestMode) {
       const customersWithIds = newCustomers.map(c => ({...c, id: crypto.randomUUID()}));
       setLocalCustomers(prev => [...prev, ...customersWithIds]);
    } else if (user) {
      try {
        const batch = writeBatch(db);
        const customersCollectionRef = collection(db, 'users', user.uid, 'customers');
        newCustomers.forEach((customerData) => {
            const newCustomerRef = doc(customersCollectionRef);
            batch.set(newCustomerRef, customerData);
        });
        await batch.commit();
        await loadAllCustomers(); // Refresh the entire list after a bulk operation
      } catch (error) {
        console.error("Failed to bulk add customers:", error);
        alert("Failed to import customers. Please check your internet connection and try again.");
        throw error;
      }
    }
  }, [isGuestMode, user, setLocalCustomers, loadAllCustomers]);

  const setAppSettings = useCallback(async (newSettings: AppSettings | ((prev: AppSettings) => AppSettings)) => {
    if (isGuestMode) {
      setLocalAppSettings(newSettings);
    } else if (user) {
      try {
        const resolvedSettings = typeof newSettings === 'function' ? newSettings(firebaseAppSettings) : newSettings;
        await setDoc(doc(db, "users", user.uid), { settings: resolvedSettings }, { merge: true });
      } catch (error) {
         console.error("Failed to save settings:", error);
         alert("Failed to save settings. Please check your internet connection and try again.");
         throw error;
      }
    }
  }, [isGuestMode, user, firebaseAppSettings, setLocalAppSettings]);
  
  const requestSignOut = useCallback(() => setIsConfirmingLogout(true), []);

  const confirmSignOut = async () => {
    setIsSigningOut(true);
    try {
        isGuestMode ? setIsGuestMode(false) : await signOut(auth);
    } catch (e) {
      console.error("Sign out error", e);
    } finally {
      setIsSigningOut(false);
      setIsConfirmingLogout(false);
    }
  };
  
  // Effect for Auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      // Clear all firebase-related data whenever auth state changes
      setFirebaseCustomers([]);
      setSearchResults(null);
      
      setUser(currentUser);
      
      if (currentUser) {
        setIsGuestMode(false);
      } else {
        // If logged out, ensure we are not in guest mode (login screen will handle that choice)
        // and reset any potentially lingering firebase settings.
        setIsGuestMode(false);
        setFirebaseAppSettings({ paymentLink: '' });
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);
  
  // Effect for user data loading when logged in
  useEffect(() => {
    let settingsUnsubscribe: (() => void) | undefined;

    const loadUserData = async (currentUser: User) => {
        setLoading(true);

        const userDocRef = doc(db, 'users', currentUser.uid);
        settingsUnsubscribe = onSnapshot(userDocRef, (docSnap) => {
            if (docSnap.exists()) {
                setFirebaseAppSettings(docSnap.data().settings || { paymentLink: '' });
            } else {
                // If the user document doesn't exist, create it.
                setDoc(userDocRef, { settings: { paymentLink: '' } });
            }
        });
        
        // This function will fetch all customers and set loading to false.
        await loadAllCustomers();
    };

    if (user) {
        loadUserData(user);
    }

    // Cleanup subscription on component unmount or when user logs out.
    return () => {
        if (settingsUnsubscribe) {
            settingsUnsubscribe();
        }
    };
  }, [user, loadAllCustomers]);
  
  // Effect for resetting local reminder state daily
  useEffect(() => {
    if (localReminderState.date !== todayStr) {
        setLocalReminderState({ date: todayStr, sentIds: [], dismissedIds: [] });
    }
  }, [todayStr, localReminderState.date, setLocalReminderState]);

  const performSearch = useCallback((term: string) => {
    const sourceCustomers = isGuestMode ? localCustomers : firebaseCustomers;

    if (!term.trim()) { 
        setSearchResults(null); 
        return; 
    }
    const fuse = new Fuse(sourceCustomers, { 
        keys: ['name', 'mobile', 'address', 'serialNumber'], 
        threshold: 0.4 
    });
    setSearchResults(fuse.search(term).map(r => r.item));
  }, [isGuestMode, localCustomers, firebaseCustomers]);

  const toggleTheme = useCallback(() => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  }, [theme, setTheme]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);
  
  const handleGuestLogin = () => {
    setIsGuestMode(true);
    setUser(null);
    setLoading(false);
  };

  const dismissReminder = useCallback((reminderId: string) => {
    setLocalReminderState(prev => ({
        ...prev,
        dismissedIds: [...new Set([...prev.dismissedIds, reminderId])],
    }));
  }, [setLocalReminderState]);
  
  const toggleReminderSentStatus = useCallback((reminderId: string) => {
    setLocalReminderState(prev => {
        const isCurrentlySent = prev.sentIds.includes(reminderId);
        const newSentIds = isCurrentlySent
            ? prev.sentIds.filter(id => id !== reminderId)
            : [...prev.sentIds, reminderId];
        return { ...prev, sentIds: newSentIds };
    });
  }, [setLocalReminderState]);

  const dailyReminders = useMemo(() => {
    if (customers.length === 0) return [];
    
    const idealReminders = generateDailyReminders(customers, appSettings);
    
    // All reminder state is now local, unifying behavior
    return idealReminders.map(r => ({ ...r, sent: localReminderState.sentIds.includes(r.id) }));
  }, [customers, appSettings, localReminderState.sentIds]);

  const markAllRemindersAsSent = useCallback(() => {
    const pendingIds = dailyReminders.filter(r => !r.sent).map(r => r.id);
    if (pendingIds.length > 0) {
        setLocalReminderState(prev => ({
            ...prev,
            sentIds: [...new Set([...prev.sentIds, ...pendingIds])],
        }));
    }
  }, [dailyReminders, setLocalReminderState]);

  const forceReminderGeneration = useCallback(() => {
    setLocalReminderState(prev => ({ ...prev, dismissedIds: [] }));
    alert("Dismissed reminders have been restored for today.");
  }, [setLocalReminderState]);

  const visibleDailyReminders = useMemo(() => {
      return dailyReminders.filter(reminder => !localReminderState.dismissedIds.includes(reminder.id));
  }, [dailyReminders, localReminderState.dismissedIds]);

  if (loading) {
    return <div className="flex justify-center items-center h-screen bg-gray-50 dark:bg-gray-900"><p className="text-gray-600 dark:text-gray-300">Loading your data...</p></div>;
  }

  if (!user && !isGuestMode) {
    return <Login onGuestLogin={handleGuestLogin} />;
  }

  const renderView = () => {
    switch (view.page) {
      case 'customers': return <CustomerList />;
      case 'profile': return <CustomerProfile customerId={view.customerId} />;
      case 'reminders': return <Reminders />;
      case 'settings': return <Settings />;
      case 'dashboard':
      default:
        return <Dashboard />;
    }
  };

  return (
    <AppContext.Provider value={{
      customers,
      addCustomer,
      updateCustomer,
      deleteCustomer,
      bulkAddCustomers,
      view,
      setView,
      theme,
      toggleTheme,
      appSettings,
      setAppSettings,
      user,
      isGuestMode,
      loading,
      requestSignOut,
      dailyReminders: visibleDailyReminders,
      dismissReminder,
      forceReminderGeneration,
      toggleReminderSentStatus,
      markAllRemindersAsSent,
      performSearch,
      clearSearch,
      searchResults,
    }}>
      <div className={`min-h-screen ${theme}`}>
        <div className="bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 min-h-screen pb-16">
          <ConfirmationModal isOpen={isConfirmingLogout} title="Confirm Sign Out" message="Are you sure you want to sign out?" onConfirm={confirmSignOut} onCancel={() => setIsConfirmingLogout(false)} confirmText="Sign Out" isSubmitting={isSigningOut} confirmButtonVariant="primary" />
          {!isFirebaseConfigured && <FirebaseWarningBanner />}
          <Header />
          <main className="container mx-auto p-4 sm:p-6 lg:p-8">
            <Suspense fallback={<div className="flex justify-center items-center h-64"><p className="text-gray-600 dark:text-gray-300">Loading page...</p></div>}>
              {renderView()}
            </Suspense>
          </main>
          <Suspense fallback={null}>
            <BottomNavBar />
          </Suspense>
        </div>
      </div>
    </AppContext.Provider>
  );
};

export default App;
