import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { Dashboard } from './Dashboard';
import { TradeJournal } from './TradeJournal';
import { SelfAnalysis } from './SelfAnalysis';
import { TraderToolkit } from './TraderToolkit';
import { Settings } from './Settings';
import { CommandPalette } from './CommandPalette';
import { TradeModal } from './TradeModal';
import { Header } from './Header';
import type { Trade } from '../types';
import { HomeIcon, BookOpenIcon, TargetIcon, PlusIcon, CalculatorIcon, CalendarIcon } from './icons';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { setView } from '../store/appSlice';
import { saveTrade as saveTradeAction, deleteTrade as deleteTradeAction } from '../store/dataSlice';
import { OnboardingTour } from './OnboardingTour';
import { CalendarView } from './CalendarView';

export const Cockpit: React.FC = () => {
  const dispatch = useAppDispatch();
  const view = useAppSelector((state) => state.app.view);
  const { currentUser } = useAppSelector((state) => state.auth);
  const { activeTradingAccountId } = useAppSelector((state) => state.data);

  const [isCommandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [tradeToEdit, setTradeToEdit] = useState<Trade | Partial<Trade> | null>(null);
  const [isTradeModalOpen, setTradeModalOpen] = useState(false);
  const [isOnboardingOpen, setOnboardingOpen] = useState(false);
  const [isSidebarOpen, setSidebarOpen] = useState(false);

  const openNewTradeModal = useCallback((pendingTradeData?: Partial<Trade>) => {
    setTradeToEdit(pendingTradeData || null);
    setTradeModalOpen(true);
  }, []);

  const handleEditTrade = useCallback((trade: Trade) => {
    setTradeToEdit(trade);
    setTradeModalOpen(true);
  }, []);

  const handleSaveTrade = useCallback((tradeToSave: Trade) => {
    dispatch(saveTradeAction(tradeToSave));
    setTradeModalOpen(false);
  }, [dispatch]);
  
  const handleDeleteTrade = useCallback((tradeId: string) => {
    if (currentUser && activeTradingAccountId) {
        dispatch(deleteTradeAction({ userId: currentUser.id, accountId: activeTradingAccountId, tradeId }));
        setTradeModalOpen(false);
    }
  }, [dispatch, currentUser, activeTradingAccountId]);

  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  const toggleSidebar = useCallback(() => setSidebarOpen((prev) => !prev), []);

  const handleCloseOnboarding = () => {
    setOnboardingOpen(false);
    localStorage.setItem('traders_dash_onboarding_complete_v1', 'true');
  };

  useEffect(() => {
    const onboardingComplete = localStorage.getItem('traders_dash_onboarding_complete_v1');
    if (!onboardingComplete) {
      setTimeout(() => setOnboardingOpen(true), 500);
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault();
        setCommandPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const commands = useMemo(() => [
    { name: 'Dashboard', keywords: 'home main', action: () => dispatch(setView('dashboard')), icon: <HomeIcon className="w-5 h-5" /> },
    { name: 'Trade Journal', keywords: 'trades log', action: () => dispatch(setView('journal')), icon: <BookOpenIcon className="w-5 h-5" /> },
    { name: 'Calendar', keywords: 'month week day view', action: () => dispatch(setView('calendar')), icon: <CalendarIcon className="w-5 h-5" /> },
    { name: "Trader's Toolkit", keywords: 'calculator risk position size', action: () => dispatch(setView('toolkit')), icon: <CalculatorIcon className="w-5 h-5" /> },
    { name: 'Self Analysis', keywords: 'swot evolution review', action: () => dispatch(setView('analysis')), icon: <TargetIcon className="w-5 h-5" /> },
    { name: 'Log New Trade', keywords: 'add create', action: () => openNewTradeModal(), icon: <PlusIcon className="w-5 h-5" /> },
  ], [dispatch, openNewTradeModal]);

  const renderView = () => {
    switch (view) {
      case 'dashboard':
        return <Dashboard />;
      case 'journal':
        return <TradeJournal onEditTrade={handleEditTrade} onLogNewTrade={openNewTradeModal} />;
      case 'calendar':
        return <CalendarView />;
      case 'toolkit':
        return <TraderToolkit onLogPendingTrade={openNewTradeModal} />;
      case 'analysis':
        return <SelfAnalysis />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="tn-layout">
      <div className={`tn-layout__sidebar ${isSidebarOpen ? 'tn-layout__sidebar--visible' : ''}`}>
        <Sidebar onNavigate={closeSidebar} />
      </div>
      <div className="tn-layout__content">
        <div
          className={`tn-layout__backdrop ${isSidebarOpen ? 'tn-layout__backdrop--visible' : ''}`}
          onClick={closeSidebar}
          aria-hidden={!isSidebarOpen}
        />
        <Header
          onToggleSidebar={toggleSidebar}
          onAddTrade={() => openNewTradeModal()}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          currentView={view}
        />
        <div className="tn-content__inner">
          <main className="tn-layout__main">
            {renderView()}
          </main>
        </div>
      </div>
      <CommandPalette isOpen={isCommandPaletteOpen} setIsOpen={setCommandPaletteOpen} commands={commands} />
      <OnboardingTour isOpen={isOnboardingOpen} onClose={handleCloseOnboarding} />
      {isTradeModalOpen && (
        <TradeModal 
          isOpen={isTradeModalOpen}
          onClose={() => setTradeModalOpen(false)}
          trade={tradeToEdit}
          onSave={handleSaveTrade}
          onDelete={handleDeleteTrade}
        />
      )}
    </div>
  );
};