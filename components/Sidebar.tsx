import React from 'react';
import { HomeIcon, BookOpenIcon, TargetIcon, ExternalLinkIcon, CalculatorIcon, CalendarIcon } from './icons';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { setView } from '../store/appSlice';
import { signOut } from '../store/authSlice';

const NavItem: React.FC<{
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
}> = ({ icon, label, isActive, onClick }) => (
  <button
    onClick={onClick}
    aria-label={label}
    title={label}
    className={`tn-menu__item ${isActive ? 'tn-menu__item--active' : ''}`}
  >
    <span className="tn-menu__item-icon">{icon}</span>
    <span>{label}</span>
  </button>
);

const UserProfile: React.FC<{ onNavigate?: () => void }> = ({ onNavigate }) => {
  const { currentUser } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const [isOpen, setIsOpen] = React.useState(false);

  if (!currentUser) return null;

  const handleSettings = () => {
    dispatch(setView('settings'));
    setIsOpen(false);
    onNavigate?.();
  };

  const handleLogout = async () => {
    try {
      await dispatch(signOut()).unwrap();
    } catch (error) {
      console.error('Failed to sign out', error);
    }
    setIsOpen(false);
    onNavigate?.();
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="tn-menu__profile-button w-full justify-between"
        title="Account menu"
      >
        <span className="tn-menu__profile" data-testid="profile-trigger">
          <span className="tn-menu__profile-avatar">{currentUser.fullName.charAt(0)}</span>
          <span className="hidden md:inline text-sm">{currentUser.fullName}</span>
        </span>
        <svg
          className={`w-4 h-4 text-white/70 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {isOpen && (
        <div className="absolute left-0 right-0 mt-2 bg-gray-900/95 border border-gray-700 rounded-lg shadow-xl backdrop-blur p-2 z-10">
          <button
            onClick={handleSettings}
            className="w-full text-left px-3 py-2 text-sm rounded-md text-gray-200 hover:bg-gray-800"
          >
            Settings
          </button>
          <button
            onClick={handleLogout}
            className="w-full text-left px-3 py-2 text-sm rounded-md text-red-300 hover:bg-gray-800"
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
};

interface SidebarProps {
  onNavigate?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onNavigate }) => {
  const view = useAppSelector((state) => state.app.view);
  const dispatch = useAppDispatch();

  const menuGroups = [
    {
      label: 'Analyze',
      items: [
        { key: 'dashboard', label: 'Dashboard', icon: <HomeIcon className="w-5 h-5" /> },
        { key: 'calendar', label: 'Calendar', icon: <CalendarIcon className="w-5 h-5" /> },
      ],
    },
    {
      label: 'Reflect',
      items: [
        { key: 'journal', label: 'Trade Journal', icon: <BookOpenIcon className="w-5 h-5" /> },
        { key: 'analysis', label: 'Self Analysis', icon: <TargetIcon className="w-5 h-5" /> },
      ],
    },
    {
      label: 'Tools',
      items: [
        { key: 'toolkit', label: "Trader's Toolkit", icon: <CalculatorIcon className="w-5 h-5" /> },
        { key: 'settings', label: 'Settings', icon: <TargetIcon className="w-5 h-5" /> },
      ],
    },
  ];

  const handleViewChange = (targetView: string) => () => {
    dispatch(setView(targetView));
    onNavigate?.();
  };

  return (
    <aside className="tn-menu">
      <div className="tn-menu__logo">
        <span className="tn-menu__logo-badge">TD</span>
        <span>Trader's Dash</span>
      </div>
      <div className="tn-menu__groups">
        {menuGroups.map((group) => (
          <section key={group.label} className="tn-menu__group">
            <span className="tn-menu__label">{group.label}</span>
            <div className="tn-menu__items">
              {group.items.map((item) => (
                <NavItem
                  key={item.key}
                  icon={item.icon}
                  label={item.label}
                  isActive={view === item.key}
                  onClick={handleViewChange(item.key)}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
      <div className="tn-menu__footer">
        <a
          href="https://github.com/google/generative-ai-docs/tree/main/site/en/gemini-api/docs/get-started/tutorial.md"
          target="_blank"
          rel="noopener noreferrer"
          title="Gemini API Docs"
          className="tn-menu__link"
          onClick={onNavigate}
        >
          <span className="tn-menu__item-icon"><ExternalLinkIcon className="w-5 h-5" /></span>
          <span>Gemini API Docs</span>
        </a>
        <UserProfile onNavigate={onNavigate} />
      </div>
    </aside>
  );
};