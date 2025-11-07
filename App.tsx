
import React, { useEffect } from 'react';
import { useAppSelector, useAppDispatch } from './store/hooks';
import { initializeApp } from './store/authSlice';
import { Auth } from './components/Auth';
import { Cockpit } from './components/Cockpit';

const AppRouter: React.FC = () => {
    const { currentUser } = useAppSelector((state) => state.auth);
    const { isInitialized } = useAppSelector((state) => state.app);

    if (!isInitialized) {
        return (
            <div className="flex h-screen w-screen items-center justify-center bg-gray-900 text-gray-400">
                <div className="flex flex-col items-center">
                    <svg className="animate-spin h-8 w-8 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <p className="mt-4">Initializing Dash...</p>
                </div>
            </div>
        );
    }

    return currentUser ? <Cockpit /> : <Auth />;
};

const App: React.FC = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(initializeApp());
  }, [dispatch]);

  return <AppRouter />;
};

export default App;
