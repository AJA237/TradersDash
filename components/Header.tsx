import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { setActiveTradingAccountById, fetchDataForAccount } from '../store/dataSlice';
import { setView } from '../store/appSlice';
import { PlusIcon, BookOpenIcon, CalendarIcon, HomeIcon, CalculatorIcon, TargetIcon } from './icons';

interface HeaderProps {
  onToggleSidebar?: () => void;
  onAddTrade: () => void;
  onOpenCommandPalette: () => void;
  currentView: string;
}

const viewMeta = {
  dashboard: {
    title: 'Dashboard',
    section: 'Analyze',
    icon: <HomeIcon className="w-5 h-5 text-blue-400" />,
    description: 'Monitor your equity curve and trading KPIs',
  },
  journal: {
    title: 'Trade Journal',
    section: 'Reflect',
    icon: <BookOpenIcon className="w-5 h-5 text-blue-400" />,
    description: 'Review trade-by-trade performance and notes',
  },
  calendar: {
    title: 'Trading Calendar',
    section: 'Analyze',
    icon: <CalendarIcon className="w-5 h-5 text-blue-400" />,
    description: 'Visualize trades across time and sessions',
  },
  toolkit: {
    title: "Trader's Toolkit",
    section: 'Tools',
    icon: <CalculatorIcon className="w-5 h-5 text-blue-400" />,
    description: 'Leverage calculators to plan and manage risk',
  },
  analysis: {
    title: 'Self Analysis',
    section: 'Reflect',
    icon: <TargetIcon className="w-5 h-5 text-blue-400" />,
    description: 'Track habits and insights to refine your edge',
  },
  settings: {
    title: 'Settings',
    section: 'Tools',
    icon: <TargetIcon className="w-5 h-5 text-blue-400" />,
    description: 'Manage accounts, integrations, and preferences',
  },
};

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar, onAddTrade, onOpenCommandPalette, currentView }) => {
  const dispatch = useAppDispatch();
  const { currentUser } = useAppSelector(state => state.auth);
  const { tradingAccounts, activeTradingAccountId } = useAppSelector(state => state.data);
  const activeTradingAccount = tradingAccounts.find(a => a.id === activeTradingAccountId);

  const [isAddMenuOpen, setAddMenuOpen] = useState(false);
  const addMenuRef = useRef<HTMLDivElement | null>(null);

  const meta = useMemo(() => viewMeta[currentView as keyof typeof viewMeta] ?? viewMeta.dashboard, [currentView]);

  useEffect(() => {
    setAddMenuOpen(false);
  }, [currentView]);

  const handleAccountChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const accountId = event.target.value;
    dispatch(setActiveTradingAccountById(accountId));
  };

  useEffect(() => {
    if (currentUser && activeTradingAccountId) {
      dispatch(fetchDataForAccount({ userId: currentUser.id, accountId: activeTradingAccountId }));
    }
  }, [activeTradingAccountId, currentUser, dispatch]);

  const handleManageAccounts = () => {
    dispatch(setView('settings'));
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(event.target as Node)) {
        setAddMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAddAction = (callback: () => void) => {
    callback();
    setAddMenuOpen(false);
  };

  const renderSidebarToggle = () => (
    <button
      type="button"
      onClick={onToggleSidebar}
      className="md:hidden inline-flex items-center justify-center rounded-md border border-gray-700/60 bg-gray-800/70 p-2 text-gray-200 hover:bg-gray-700"
      aria-label="Open navigation"
    >
      <span className="sr-only">Open navigation</span>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="3" y1="6" x2="21" y2="6" />
        <line x1="3" y1="12" x2="21" y2="12" />
        <line x1="3" y1="18" x2="21" y2="18" />
      </svg>
    </button>
  );

  return (
    <header className="tn-content__toolbar flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-4 py-3 bg-black/30 backdrop-blur">
      <div className="flex items-start md:items-center gap-3">
        {renderSidebarToggle()}
        <div className="space-y-1">
          <div className="text-[0.7rem] uppercase tracking-[0.35em] text-white/40">{meta.section}</div>
          <div className="flex items-center gap-2">
            {meta.icon}
            <h1 className="text-lg md:text-xl font-semibold text-white">{meta.title}</h1>
          </div>
          <p className="hidden md:block text-xs text-white/50 max-w-xl">{meta.description}</p>
        </div>
      </div>
      <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
        <div className="flex flex-col md:flex-row md:items-center gap-2 text-sm text-gray-200">
          {activeTradingAccount ? (
            <div className="flex items-center gap-2">
              <label htmlFor="account-selector" className="hidden md:block text-xs uppercase tracking-[0.2em] text-white/50">
                Active Account
              </label>
              <select
                id="account-selector"
                value={activeTradingAccount.id}
                onChange={handleAccountChange}
                className="bg-gray-800/70 border border-gray-700 rounded-md px-3 py-1.5 text-white font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {tradingAccounts.map(account => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <span>No trading account selected</span>
              <button
                title="Manage Accounts"
                onClick={handleManageAccounts}
                className="inline-flex items-center gap-2 text-xs bg-gray-700 hover:bg-gray-600 text-gray-200 font-semibold py-1 px-3 rounded-lg transition-colors duration-200"
              >
                <PlusIcon className="w-4 h-4" />
                Create Account
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2" ref={addMenuRef}>
          <button
            onClick={onOpenCommandPalette}
            className="hidden md:inline-flex items-center gap-2 rounded-md border border-gray-700 bg-transparent px-3 py-1.5 text-xs font-semibold text-white/70 hover:text-white hover:border-gray-500 transition-colors"
            title="Command Palette"
          >
            <span>Command</span>
            <span className="rounded bg-gray-800 px-1.5 py-0.5 font-mono text-[0.65rem] text-white/70">⌘K</span>
          </button>
          <div className="relative">
            <button
              onClick={() => setAddMenuOpen(prev => !prev)}
              className="inline-flex items-center gap-2 rounded-md bg-blue-500/90 hover:bg-blue-500 text-white font-semibold px-3 py-1.5 transition-colors"
            >
              <PlusIcon className="w-4 h-4" />
              Add
              <svg className={`w-4 h-4 transition-transform ${isAddMenuOpen ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.093l3.71-3.86a.75.75 0 111.08 1.04l-4.24 4.41a.75.75 0 01-1.08 0l-4.24-4.41a.75.75 0 01.02-1.06z" clipRule="evenodd" />
              </svg>
            </button>
            {isAddMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 rounded-lg border border-gray-700 bg-gray-900/95 shadow-xl backdrop-blur text-sm text-gray-200">
                <button
                  onClick={() => handleAddAction(onAddTrade)}
                  className="flex w-full items-center gap-2 px-3 py-2 hover:bg-gray-800"
                >
                  <PlusIcon className="w-4 h-4 text-blue-300" />
                  Log New Trade
                </button>
                <button
                  onClick={() => handleAddAction(() => dispatch(setView('journal')))}
                  className="flex w-full items-center gap-2 px-3 py-2 hover:bg-gray-800"
                >
                  <BookOpenIcon className="w-4 h-4 text-blue-300" />
                  Open Journal
                </button>
                <button
                  onClick={() => handleAddAction(() => dispatch(setView('calendar')))}
                  className="flex w-full items-center gap-2 px-3 py-2 hover:bg-gray-800"
                >
                  <CalendarIcon className="w-4 h-4 text-blue-300" />
                  View Calendar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
