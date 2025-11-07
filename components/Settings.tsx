// Fix: Replaced invalid HTML content with a complete React component for Settings.
import React, { useState, useEffect } from 'react';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import {
    updateUserSettings,
    addTradingAccount,
    deleteTradingAccount,
    setIncludeSampleData,
    removeSampleData,
    fetchDataForAccount,
} from '../store/dataSlice';
import type { UserSettings, TradingAccount, Session, TradingPlan, JournalSettings } from '../types';
import { Card } from './ui/Card';
import { TagInput } from './ui/TagInput';
import { PlusIcon, Trash2Icon } from './icons';

// --- DEFAULTS ---
const DEFAULT_TRADING_PLAN: TradingPlan = {
  standardRisk: 1.0,
  maxDailyLoss: 3.0,
  maxConsecutiveLosses: 3,
  weeklyProfitTarget: 5.0,
  riskReductionRule: { active: false, consecutiveLosses: 2, reducedRisk: 0.5 },
  timezone: "GMT",
  coreSessions: ['London', 'New York'],
  nudgeOnSessionMismatch: true,
  corePairs: ['EUR/USD', 'GBP/USD', 'USD/JPY'],
  nudgeOnPairMismatch: true,
};

const DEFAULT_JOURNAL_SETTINGS: JournalSettings = {
    confirmationTags: ['BOS', 'Imbalance', 'FU Candle', 'IC Candle'],
    mindsetTags: ['Confident', 'FOMO', 'Hesitant', 'Revenge Trading'],
    customQuestions: [
        "What were my feelings during the trade?",
        "What did I like about this trade?",
        "What did I dislike about this trade?",
        "What are my key insights from this trade?",
    ],
};

// --- Reusable components ---
const LabeledInput: React.FC<{ label: string; children: React.ReactNode; className?: string }> = ({ label, children, className }) => (
  <div className={`flex flex-col ${className}`}>
    <label className="mb-1.5 text-sm font-medium text-gray-400">{label}</label>
    {children}
  </div>
);

const baseInputClasses = "bg-gray-700/50 border border-gray-600 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full text-sm";
const baseButtonClasses = "px-4 py-2 rounded-md text-sm font-semibold transition-colors";

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <Card>
        <h2 className="text-xl font-semibold text-white mb-4 border-b border-gray-700 pb-2">{title}</h2>
        <div className="space-y-4">
            {children}
        </div>
    </Card>
);

const SampleDataControls: React.FC = () => {
    const dispatch = useAppDispatch();
    const { currentUser } = useAppSelector(state => state.auth);
    const { includeSampleData, activeTradingAccountId } = useAppSelector(state => state.data);
    const [isRemoving, setIsRemoving] = useState(false);

    const handleToggle = () => {
        if (!currentUser || !activeTradingAccountId) {
            dispatch(setIncludeSampleData(!includeSampleData));
            return;
        }
        dispatch(setIncludeSampleData(!includeSampleData));
        dispatch(fetchDataForAccount({ userId: currentUser.id, accountId: activeTradingAccountId }));
    };

    const handleRemoveSamples = async () => {
        if (!currentUser) return;
        if (!window.confirm('Remove all sample trades from your workspace?')) return;
        try {
            setIsRemoving(true);
            await dispatch(removeSampleData({ userId: currentUser.id })).unwrap();
        } finally {
            setIsRemoving(false);
        }
    };

    return (
        <Section title="Sample Data">
            <p className="text-sm text-gray-400">
                Trader's Dash preloads a handful of mock trades to help you explore the dashboard. You can hide them from metrics
                or purge them once you have real executions.
            </p>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <label className="inline-flex items-center gap-3">
                    <input
                        type="checkbox"
                        checked={includeSampleData}
                        onChange={handleToggle}
                    />
                    <span className="text-sm text-gray-200">Show sample trades in analytics</span>
                </label>
                <button
                    onClick={handleRemoveSamples}
                    disabled={isRemoving}
                    className={`${baseButtonClasses} bg-red-600 hover:bg-red-500 text-white disabled:opacity-60 disabled:cursor-not-allowed`}
                >
                    {isRemoving ? 'Removing...' : 'Delete Sample Trades'}
                </button>
            </div>
        </Section>
    );
};

const TradingPlanSettings: React.FC<{ settings: UserSettings, onSave: (settings: UserSettings) => void }> = ({ settings, onSave }) => {
    // Fix: Initialize state with a default object to prevent crashes if settings.tradingPlan is undefined.
    const [plan, setPlan] = useState(settings.tradingPlan || DEFAULT_TRADING_PLAN);

    useEffect(() => {
        // Fix: Synchronize state, falling back to default if the prop becomes undefined.
        setPlan(settings.tradingPlan || DEFAULT_TRADING_PLAN);
    }, [settings.tradingPlan]);

    const handleChange = (key: keyof typeof plan, value: any) => {
        setPlan(prev => ({ ...(prev || DEFAULT_TRADING_PLAN), [key]: value }));
    };
    
    const handleRiskRuleChange = (key: keyof typeof plan.riskReductionRule, value: any) => {
        setPlan(prev => ({ ...(prev || DEFAULT_TRADING_PLAN), riskReductionRule: { ...(prev?.riskReductionRule || DEFAULT_TRADING_PLAN.riskReductionRule), [key]: value } }));
    };

    const handleSave = () => {
        onSave({ ...settings, tradingPlan: plan });
    };

    const sessions: Session[] = ['London', 'New York', 'Tokyo', 'Sydney'];

    return (
        <Section title="Trading Plan">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <LabeledInput label="Standard Risk (%)"><input type="number" value={plan.standardRisk} onChange={e => handleChange('standardRisk', parseFloat(e.target.value) || 0)} className={baseInputClasses} /></LabeledInput>
                <LabeledInput label="Max Daily Loss (%)"><input type="number" value={plan.maxDailyLoss} onChange={e => handleChange('maxDailyLoss', parseFloat(e.target.value) || 0)} className={baseInputClasses} /></LabeledInput>
                <LabeledInput label="Max Consecutive Losses"><input type="number" value={plan.maxConsecutiveLosses} onChange={e => handleChange('maxConsecutiveLosses', parseInt(e.target.value, 10) || 0)} className={baseInputClasses} /></LabeledInput>
            </div>
             <LabeledInput label="Core Pairs"><TagInput tags={plan.corePairs} setTags={tags => handleChange('corePairs', tags)} placeholder="e.g., EUR/USD" /></LabeledInput>
            <LabeledInput label="Core Sessions">
                <div className="flex flex-wrap gap-2">
                    {sessions.map(s => (
                        <button 
                            key={s}
                            onClick={() => {
                                const newSessions = plan.coreSessions.includes(s) ? plan.coreSessions.filter(cs => cs !== s) : [...plan.coreSessions, s];
                                handleChange('coreSessions', newSessions);
                            }}
                            className={`${baseButtonClasses} ${plan.coreSessions.includes(s) ? 'bg-blue-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>
                            {s}
                        </button>
                    ))}
                </div>
            </LabeledInput>
            <div className="pt-4 border-t border-gray-700">
                <h3 className="font-semibold text-gray-300 mb-2">Risk Reduction Rule</h3>
                <div className="flex items-center space-x-4">
                    <label className="flex items-center space-x-2 cursor-pointer"><input type="checkbox" checked={plan.riskReductionRule.active} onChange={e => handleRiskRuleChange('active', e.target.checked)} /><span>Active</span></label>
                    <LabeledInput label="After X losses"><input type="number" value={plan.riskReductionRule.consecutiveLosses} onChange={e => handleRiskRuleChange('consecutiveLosses', parseInt(e.target.value, 10) || 0)} className={baseInputClasses} disabled={!plan.riskReductionRule.active} /></LabeledInput>
                    <LabeledInput label="Reduce risk to (%)"><input type="number" value={plan.riskReductionRule.reducedRisk} onChange={e => handleRiskRuleChange('reducedRisk', parseFloat(e.target.value) || 0)} className={baseInputClasses} disabled={!plan.riskReductionRule.active} /></LabeledInput>
                </div>
            </div>
            <div className="flex justify-end pt-4"><button onClick={handleSave} className={`${baseButtonClasses} bg-blue-600 hover:bg-blue-700 text-white`}>Save Trading Plan</button></div>
        </Section>
    );
};

const JournalSettingsComponent: React.FC<{ settings: UserSettings, onSave: (settings: UserSettings) => void }> = ({ settings, onSave }) => {
    // Fix: Initialize state with a default object to prevent crashes if settings.journalSettings is undefined.
    const [journal, setJournal] = useState(settings.journalSettings || DEFAULT_JOURNAL_SETTINGS);

     useEffect(() => {
        // Fix: Synchronize state, falling back to default if the prop becomes undefined.
        setJournal(settings.journalSettings || DEFAULT_JOURNAL_SETTINGS);
    }, [settings.journalSettings]);

    const handleChange = (key: keyof typeof journal, value: any) => {
        setJournal(prev => ({ ...(prev || DEFAULT_JOURNAL_SETTINGS), [key]: value }));
    };
    
    const handleSave = () => {
        onSave({ ...settings, journalSettings: journal });
    };

    return (
        <Section title="Journal Settings">
            <LabeledInput label="Strategy Confirmation Tags"><TagInput tags={journal.confirmationTags} setTags={tags => handleChange('confirmationTags', tags)} /></LabeledInput>
            <LabeledInput label="Mindset Tags"><TagInput tags={journal.mindsetTags} setTags={tags => handleChange('mindsetTags', tags)} /></LabeledInput>
            <LabeledInput label="Custom Journal Questions"><TagInput tags={journal.customQuestions} setTags={tags => handleChange('customQuestions', tags)} /></LabeledInput>
            <div className="flex justify-end pt-4"><button onClick={handleSave} className={`${baseButtonClasses} bg-blue-600 hover:bg-blue-700 text-white`}>Save Journal Settings</button></div>
        </Section>
    );
};

const AccountManager: React.FC = () => {
    const dispatch = useAppDispatch();
    const { currentUser } = useAppSelector(state => state.auth);
    const { tradingAccounts } = useAppSelector(state => state.data);
    const [isAdding, setIsAdding] = useState(false);
    const [newAccount, setNewAccount] = useState({ name: '', startingBalance: 50000, currency: 'USD' as const });

    const handleAddAccount = () => {
        if (!currentUser || !newAccount.name) return;
        dispatch(addTradingAccount({ userId: currentUser.id, accountData: newAccount }));
        setIsAdding(false);
        setNewAccount({ name: '', startingBalance: 50000, currency: 'USD' });
    };

    const handleDelete = (accountId: string) => {
        if (!currentUser) return;
        if (window.confirm("Are you sure? This will delete the account and all its data.")) {
            dispatch(deleteTradingAccount({ userId: currentUser.id, accountId }));
        }
    };
    
    return (
        <Section title="Trading Accounts">
            <div className="space-y-2">
            {tradingAccounts.map(acc => (
                <div key={acc.id} className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                    <div>
                        <p className="font-semibold">{acc.name} {acc.isDefault && <span className="text-xs text-blue-400">(Default)</span>}</p>
                        <p className="text-sm text-gray-400">{new Intl.NumberFormat('en-US', { style: 'currency', currency: acc.currency }).format(acc.startingBalance)} Starting Balance</p>
                    </div>
                    <button onClick={() => handleDelete(acc.id)} className="text-gray-400 hover:text-red-400"><Trash2Icon className="w-5 h-5"/></button>
                </div>
            ))}
            </div>
            {isAdding ? (
                 <div className="p-3 bg-gray-700/50 rounded-lg space-y-3 mt-4">
                    <h3 className="font-semibold">New Account</h3>
                     <div className="grid grid-cols-3 gap-3">
                         <input type="text" placeholder="Account Name" value={newAccount.name} onChange={e => setNewAccount({...newAccount, name: e.target.value})} className={baseInputClasses} />
                         <input type="number" placeholder="Starting Balance" value={newAccount.startingBalance} onChange={e => setNewAccount({...newAccount, startingBalance: parseFloat(e.target.value) || 0})} className={baseInputClasses} />
                         <select value={newAccount.currency} onChange={e => setNewAccount({...newAccount, currency: e.target.value as 'USD'})} className={baseInputClasses}><option>USD</option><option>EUR</option><option>GBP</option></select>
                     </div>
                     <div className="flex justify-end space-x-2">
                        <button onClick={() => setIsAdding(false)} className={`${baseButtonClasses} bg-gray-600 hover:bg-gray-500`}>Cancel</button>
                        <button onClick={handleAddAccount} className={`${baseButtonClasses} bg-blue-600 hover:bg-blue-700 text-white`}>Add Account</button>
                     </div>
                </div>
            ) : (
                <div className="flex justify-start pt-4">
                    <button onClick={() => setIsAdding(true)} className={`${baseButtonClasses} flex items-center bg-gray-600 hover:bg-gray-500`}>
                        <PlusIcon className="w-5 h-5 mr-2"/> Add Account
                    </button>
                </div>
            )}
        </Section>
    );
};


export const Settings: React.FC = () => {
    const dispatch = useAppDispatch();
    const { userSettings } = useAppSelector(state => state.data);

    if (!userSettings) {
        return <div className="p-8 text-center">Loading settings...</div>;
    }

    const handleSaveSettings = (settings: UserSettings) => {
        dispatch(updateUserSettings(settings));
    };

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-white">Settings</h1>
            <AccountManager />
            <SampleDataControls />
            <TradingPlanSettings settings={userSettings} onSave={handleSaveSettings} />
            <JournalSettingsComponent settings={userSettings} onSave={handleSaveSettings} />
        </div>
    );
};