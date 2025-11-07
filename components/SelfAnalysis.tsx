import React, { useState, useMemo, useEffect } from 'react';
import { ResponsiveContainer, AreaChart, Area, YAxis } from 'recharts';
import type { Evolution, TraderStage, Session, JournalFilterType } from '../types';
import { TRADER_STAGES } from '../types';
import { Card } from './ui/Card';
import { LightbulbIcon } from './icons';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { setView, setJournalFilter } from '../store/appSlice';
import { updateEvolution as updateEvolutionAction } from '../store/dataSlice';
import { getAIEvolutionInsight } from '../services/geminiService';
import { TagPerformance } from './analysis/TagPerformance';

const LabeledTextarea: React.FC<{ label: string; value: string; onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void; rows?: number; }> = ({ label, value, onChange, rows = 4 }) => (
    <div>
        <label className="mb-1.5 text-sm font-medium text-gray-400 block">{label}</label>
        <textarea
            value={value}
            onChange={onChange}
            rows={rows}
            className="w-full bg-gray-700/50 border border-gray-600 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
        />
    </div>
);

const AdherenceBar: React.FC<{
    label: string;
    score: number;
    description: string;
    violatingTradeIds: string[];
    filterType: JournalFilterType;
}> = ({ label, score, description, violatingTradeIds, filterType }) => {
    const dispatch = useAppDispatch();

    const handleClick = () => {
        if (violatingTradeIds.length > 0) {
            dispatch(setJournalFilter({ type: filterType, violatingTradeIds }));
            dispatch(setView('journal'));
        }
    };

    return (
        <div onClick={handleClick} className={`p-3 rounded-lg bg-gray-700/30 transition-all ${violatingTradeIds.length > 0 ? 'hover:bg-gray-700/60 cursor-pointer' : 'cursor-default'}`}>
            <div className="flex justify-between items-center mb-1">
                <span className="font-semibold text-sm">{label}</span>
                <span className="font-bold text-sm">{score.toFixed(0)}%</span>
            </div>
            <div className="w-full bg-gray-600/50 rounded-full h-2.5">
                <div className="bg-blue-500 h-2.5 rounded-full" style={{ width: `${score}%` }}></div>
            </div>
            <p className="text-xs text-gray-400 mt-1.5">{description}</p>
        </div>
    );
};

// --- Main Component ---

export const SelfAnalysis: React.FC = () => {
    const dispatch = useAppDispatch();
    const { evolution, trades, userSettings, tradingAccounts, activeTradingAccountId } = useAppSelector(state => state.data);
    const activeTradingAccount = tradingAccounts.find(a => a.id === activeTradingAccountId);

    const [localEvolution, setLocalEvolution] = useState(evolution);
    const [aiInsight, setAiInsight] = useState('');
    const [isAiLoading, setIsAiLoading] = useState(false);

    useEffect(() => {
        setLocalEvolution(evolution);
    }, [evolution]);
    
    const adherenceData = useMemo(() => {
        if (!trades || !userSettings || !activeTradingAccount || trades.length === 0) {
            return null;
        }
        
        const sortedTrades = [...trades].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        
        let cumulativePnl = 0;
        let riskAdherentLosses = 0;
        let sessionAdherentTrades = 0;
        let pairAdherentTrades = 0;
        let setupAdherentTrades = 0;
        let totalRating = 0;
        
        const violatingIds = { risk: new Set<string>(), session: new Set<string>(), pair: new Set<string>(), setup: new Set<string>()};

        const SESSIONS: { name: Session, start: number, end: number }[] = [{ name: 'Sydney', start: 22, end: 7 }, { name: 'Tokyo', start: 0, end: 9 }, { name: 'London', start: 8, end: 17 }, { name: 'New York', start: 13, end: 22 }];
        const getSessionsForDate = (date: Date) => {
            const hour = date.getUTCHours();
            return SESSIONS.filter(s => s.end < s.start ? (hour >= s.start || hour < s.end) : (hour >= s.start && hour < s.end)).map(s => s.name);
        };

        const coreSessions = userSettings.tradingPlan?.coreSessions || [];
        const corePairs = (userSettings.tradingPlan?.corePairs || []).map(p => p.replace(/[\/\s-]/g, '').toUpperCase());
        const confirmationTags = userSettings.journalSettings?.confirmationTags || [];

        for (const trade of sortedTrades) {
            const pnl = trade.pnl || 0;
            if (trade.result === 'Loss') {
                const balanceBefore = activeTradingAccount.startingBalance + cumulativePnl;
                if (balanceBefore > 0) {
                    const riskPct = (Math.abs(pnl) / balanceBefore) * 100;
                    if (riskPct <= (userSettings.tradingPlan?.standardRisk || 0) + 0.1) riskAdherentLosses++; else violatingIds.risk.add(trade.id);
                } else {
                    riskAdherentLosses++;
                }
            }
            cumulativePnl += pnl;

            const tradeSessions = getSessionsForDate(new Date(trade.date));
            const inCoreSession = tradeSessions.some(ts => coreSessions.includes(ts));
            if (inCoreSession) sessionAdherentTrades++; else violatingIds.session.add(trade.id);

            const tradePairNormalized = (trade.pair || '').replace(/[\/\s-]/g, '').toUpperCase();
            const isCorePair = corePairs.includes(tradePairNormalized);
            if (isCorePair) pairAdherentTrades++; else violatingIds.pair.add(trade.id);

            const hasDefinedTag = (trade.strategyChecklist || []).some(tag => confirmationTags.includes(tag));
            if (hasDefinedTag) setupAdherentTrades++; else violatingIds.setup.add(trade.id);
            
            totalRating += (trade.rating || 0);
        }

        const totalLosses = sortedTrades.filter(t => t.result === 'Loss').length;
        
        const scores = {
            risk: { score: totalLosses > 0 ? (riskAdherentLosses / totalLosses) * 100 : 100, violatingTradeIds: Array.from(violatingIds.risk) },
            session: { score: (sessionAdherentTrades / trades.length) * 100, violatingTradeIds: Array.from(violatingIds.session) },
            pair: { score: (pairAdherentTrades / trades.length) * 100, violatingTradeIds: Array.from(violatingIds.pair) },
            setup: { score: (setupAdherentTrades / trades.length) * 100, violatingTradeIds: Array.from(violatingIds.setup) },
            avgRating: { score: totalRating / trades.length, violatingTradeIds: [] },
        };
        
        const overallScore = (scores.risk.score + scores.session.score + scores.pair.score + scores.setup.score) / 4;

        const sparklineData = sortedTrades.slice(-30).map((t, i) => ({name: i, pnl: sortedTrades.slice(0, sortedTrades.length - 30 + i + 1).reduce((acc, trade) => acc + (trade.pnl || 0), activeTradingAccount.startingBalance) }));

        return { overallScore, ...scores, sparklineData };

    }, [trades, userSettings, activeTradingAccount]);

    useEffect(() => {
        const fetchInsight = async () => {
            if (localEvolution && adherenceData) {
                setIsAiLoading(true);
                const insight = await getAIEvolutionInsight(localEvolution.currentStage, adherenceData);
                setAiInsight(insight);
                setIsAiLoading(false);
            }
        };
        fetchInsight();
    }, [localEvolution?.currentStage, adherenceData]);
    
    if (!localEvolution || !userSettings) return <div className="text-center p-8">Loading Evolution Data...</div>;
    
    return (
        <div className="space-y-6">
            <h1 className="text-2xl md:text-3xl font-bold text-white">Trader's Evolution Engine</h1>
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                {/* --- LEFT COLUMN --- */}
                <div className="lg:col-span-2 space-y-6">
                    <h2 className="text-xl font-semibold text-gray-200 border-b border-gray-700 pb-2">The "Feel" - My Self-Assessment</h2>
                    <Card>
                        <label className="mb-2 text-base font-semibold text-gray-300 block">My Selected Stage</label>
                        <select 
                            value={localEvolution.currentStage} 
                            onChange={e => setLocalEvolution({ ...localEvolution, currentStage: e.target.value as TraderStage })}
                            className="w-full bg-gray-700/50 border border-gray-600 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            {TRADER_STAGES.map(stage => <option key={stage} value={stage}>{stage}</option>)}
                        </select>
                         <p className="text-xs text-gray-500 mt-2">Traders at 'Conscious Competence' typically maintain a Plan Adherence Score of {'>85%'}{'.'}</p>
                    </Card>
                    <Card>
                        <div className="space-y-4">
                            <h3 className="text-base font-semibold text-gray-300">My Reflection Journal</h3>
                            <LabeledTextarea label="Identify 3 reasons that may be keeping you from moving to the next stage." value={localEvolution.journal} onChange={e => setLocalEvolution({...localEvolution, journal: e.target.value})} rows={6}/>
                            <div className="flex justify-end">
                                <button onClick={() => dispatch(updateEvolutionAction(localEvolution))} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200">
                                    Save Journal
                                </button>
                            </div>
                        </div>
                    </Card>
                </div>

                {/* --- RIGHT COLUMN --- */}
                <div className="lg:col-span-3 space-y-6">
                     <h2 className="text-xl font-semibold text-gray-200 border-b border-gray-700 pb-2">The "Real" - My Data-Driven Assessment</h2>
                     {!adherenceData ? (
                        <Card className="text-center py-16">
                            <p className="text-gray-400">Not enough trade data to generate an assessment.</p>
                            <p className="text-sm text-gray-500">Log at least one trade to begin your evolution analysis.</p>
                        </Card>
                     ) : (
                        <>
                        <Card className="flex items-center justify-between p-6">
                            <div>
                                <h3 className="text-base font-semibold text-gray-300">Plan Adherence Score</h3>
                                <p className="text-5xl font-bold text-blue-400">{adherenceData.overallScore.toFixed(0)}<span className="text-3xl text-gray-400">%</span></p>
                                <p className="text-xs text-gray-500 mt-1">Weighted average of your rule adherence.</p>
                            </div>
                            <div className="w-40 h-20">
                                <ResponsiveContainer width="100%" height="100%">
                                     <AreaChart data={adherenceData.sparklineData}>
                                        <defs><linearGradient id="sparkline" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/><stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/></linearGradient></defs>
                                        <YAxis domain={['dataMin', 'dataMax']} hide/>
                                        <Area type="monotone" dataKey="pnl" stroke="#3b82f6" strokeWidth={2} fill="url(#sparkline)" />
                                     </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </Card>
                        
                        <Card>
                            <h3 className="text-base font-semibold text-gray-300 mb-4">Adherence Breakdown</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <AdherenceBar label="Risk Rule" score={adherenceData.risk.score} description={`${adherenceData.risk.violatingTradeIds.length} losing trades violated your risk rule.`} violatingTradeIds={adherenceData.risk.violatingTradeIds} filterType="risk" />
                                <AdherenceBar label="Session Rule" score={adherenceData.session.score} description={`${adherenceData.session.violatingTradeIds.length} trades were outside core sessions.`} violatingTradeIds={adherenceData.session.violatingTradeIds} filterType="session" />
                                <AdherenceBar label="Pair Rule" score={adherenceData.pair.score} description={`${adherenceData.pair.violatingTradeIds.length} trades were on non-core pairs.`} violatingTradeIds={adherenceData.pair.violatingTradeIds} filterType="pair" />
                                <AdherenceBar label="Setup Consistency" score={adherenceData.setup.score} description={`${adherenceData.setup.violatingTradeIds.length} trades lacked a setup tag.`} violatingTradeIds={adherenceData.setup.violatingTradeIds} filterType="setup" />
                            </div>
                        </Card>

                        <Card>
                             <div className="flex items-start">
                                <LightbulbIcon className="w-6 h-6 text-yellow-400 mr-4 flex-shrink-0 mt-1"/>
                                <div>
                                    <h3 className="text-base font-semibold text-gray-300">Gap Analysis AI Nudge</h3>
                                    <div className="text-sm text-gray-300 mt-2 min-h-[60px]">
                                        {isAiLoading && <p className="text-gray-500">The AI Coach is analyzing the gap between your feel and the real data...</p>}
                                        {!isAiLoading && aiInsight && <p style={{ whiteSpace: 'pre-wrap' }}>{aiInsight}</p>}
                                    </div>
                                    <button className="mt-4 bg-gray-600/50 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200 text-sm">
                                        Start "Session Discipline" Challenge
                                    </button>
                                </div>
                            </div>
                        </Card>
                        <TagPerformance />
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};