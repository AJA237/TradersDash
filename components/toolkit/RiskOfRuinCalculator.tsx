import React, { useState, useMemo, useEffect } from 'react';
import { Card } from '../ui/Card';
import { useAppSelector } from '../../store/hooks';

const LabeledInput: React.FC<{ label: string; children: React.ReactNode; subLabel?: string }> = ({ label, children, subLabel }) => (
    <div>
        <div className="flex justify-between items-baseline">
            <label className="mb-1.5 text-sm font-medium text-gray-400 block">{label}</label>
            {subLabel && <span className="text-xs text-gray-500">{subLabel}</span>}
        </div>
        {children}
    </div>
);
const baseInputClasses = "bg-gray-700/50 border border-gray-600 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full";

export const RiskOfRuinCalculator: React.FC = () => {
    const { trades, tradingAccounts, activeTradingAccountId } = useAppSelector(state => state.data);
    const activeTradingAccount = tradingAccounts.find(a => a.id === activeTradingAccountId);
    const accountBalance = (activeTradingAccount?.startingBalance || 0) + (trades || []).reduce((acc, t) => acc + (t.pnl || 0), 0);

    const historicalStats = useMemo(() => {
        if (!trades || trades.length === 0) {
            return { winRate: 50, avgWinLossRatio: 1.5 };
        }
        const wins = trades.filter(t => t.result === 'Win');
        const losses = trades.filter(t => t.result === 'Loss');
        const totalTradesWithResult = wins.length + losses.length;

        if (totalTradesWithResult === 0) {
            return { winRate: 50, avgWinLossRatio: 1.5 }; // Default for no data with results
        }
        
        const winRate = (wins.length / totalTradesWithResult) * 100;
        
        const totalWinPnl = wins.reduce((sum, t) => sum + (t.pnl || 0), 0);
        const avgWin = wins.length > 0 ? totalWinPnl / wins.length : 0;
        
        const totalLossPnl = losses.reduce((sum, t) => sum + (t.pnl || 0), 0);
        const avgLoss = losses.length > 0 ? Math.abs(totalLossPnl / losses.length) : 0;
        
        const avgWinLossRatio = avgLoss > 0 ? avgWin / avgLoss : 0;

        return { winRate, avgWinLossRatio };
    }, [trades]);
    
    const [riskPerTrade, setRiskPerTrade] = useState(1);
    const [winProbability, setWinProbability] = useState(historicalStats.winRate);
    const [avgWinLoss, setAvgWinLoss] = useState(historicalStats.avgWinLossRatio);
    
    useEffect(() => {
        setWinProbability(historicalStats.winRate);
        setAvgWinLoss(historicalStats.avgWinLossRatio);
    }, [historicalStats]);

    const riskOfRuin = useMemo(() => {
        if (riskPerTrade <= 0) return 0;
        if (accountBalance <= 0) return 100; // Prevent 0/0 resulting in NaN if balance is zero

        const W = winProbability / 100;
        if (W === 1) return 0; // Can't go broke if you never lose
        
        const L = 1 - W;
        const R = avgWinLoss;

        if (W * R - L <= 0) return 100; // Negative expectancy, ruin is certain

        const A = W * R - L;
        const RoR = Math.exp((-2 * A * (accountBalance * (riskPerTrade / 100))) / ((riskPerTrade/100 * accountBalance) * (riskPerTrade/100 * accountBalance) * (1 + R*R) ));

        return RoR * 100;
    }, [accountBalance, riskPerTrade, winProbability, avgWinLoss]);

    return (
        <Card className="max-w-md">
            <h2 className="text-lg font-semibold text-white mb-2">Risk of Ruin (RoR)</h2>
            <p className="text-sm text-gray-400 mb-4">Estimates the probability of reaching a 100% drawdown based on your parameters.</p>
            <div className="space-y-4">
                <LabeledInput label="Current Account Balance ($)">
                    <input type="text" value={accountBalance.toFixed(2)} readOnly className={`${baseInputClasses} text-gray-400`}/>
                </LabeledInput>
                <LabeledInput label="Risk per Trade (%)">
                    <input type="number" step="0.1" value={riskPerTrade} onChange={e => setRiskPerTrade(Number(e.target.value) || 0)} className={baseInputClasses} />
                </LabeledInput>
                <LabeledInput label="Win Probability (%)" subLabel="From your trade history">
                    <input type="number" step="1" value={winProbability} onChange={e => setWinProbability(Number(e.target.value) || 0)} className={baseInputClasses} />
                </LabeledInput>
                <LabeledInput label="Avg. Win / Avg. Loss Ratio" subLabel="From your trade history">
                    <input type="number" step="0.1" value={avgWinLoss} onChange={e => setAvgWinLoss(Number(e.target.value) || 0)} className={baseInputClasses} />
                </LabeledInput>
            </div>
             <div className="mt-6 border-t border-gray-700 pt-6 text-center">
                 <p className="text-sm text-gray-400">PROBABILITY OF 100% DRAWDOWN</p>
                 <p className={`text-4xl font-bold ${riskOfRuin > 10 ? 'text-red-400' : (riskOfRuin > 1 ? 'text-yellow-400' : 'text-green-400')}`}>
                    {riskOfRuin < 0.01 && riskOfRuin > 0 ? '< 0.01' : riskOfRuin.toFixed(2)}%
                 </p>
            </div>
        </Card>
    );
};