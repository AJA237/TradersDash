import React, { useState, useMemo, useEffect } from 'react';
import type { Trade } from '../../types';
import { Card } from '../ui/Card';
import { useAppSelector } from '../../store/hooks';
import { PlusIcon } from '../icons';

const LabeledInput: React.FC<{ label: string; children: React.ReactNode; className?: string }> = ({ label, children, className }) => (
  <div className={`flex flex-col ${className}`}>
    <label className="mb-1.5 text-sm font-medium text-gray-400">{label}</label>
    {children}
  </div>
);
const baseInputClasses = "bg-gray-700/50 border border-gray-600 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full";

const MOCK_PIP_VALUES = {
    'EUR/USD': 10, 'GBP/USD': 10, 'USD/JPY': 9.25, 'AUD/USD': 10, 'USD/CAD': 7.85,
};

interface PositionSizeCalculatorProps {
    onLogPendingTrade: (pendingTrade: Partial<Trade>) => void;
}

export const PositionSizeCalculator: React.FC<PositionSizeCalculatorProps> = ({ onLogPendingTrade }) => {
    const { trades, tradingAccounts, activeTradingAccountId, userSettings } = useAppSelector(state => state.data);
    const activeTradingAccount = tradingAccounts.find(a => a.id === activeTradingAccountId);
    const accountBalance = (activeTradingAccount?.startingBalance || 0) + (trades || []).reduce((acc, t) => acc + (t.pnl || 0), 0);
    const standardRisk = userSettings?.tradingPlan?.standardRisk;

    const [riskPercent, setRiskPercent] = useState(standardRisk || 1.0);
    const [stopLossPips, setStopLossPips] = useState(15);
    const [pair, setPair] = useState<keyof typeof MOCK_PIP_VALUES>('EUR/USD');

    useEffect(() => {
        if (standardRisk !== undefined) {
            setRiskPercent(standardRisk);
        }
    }, [standardRisk]);

    const { riskAmount, positionSizeLots, positionSizeUnits } = useMemo(() => {
        const riskAmountCalc = accountBalance * (riskPercent / 100);
        const pipValuePerLot = MOCK_PIP_VALUES[pair];
        
        let positionSizeLotsCalc = 0;
        if (stopLossPips > 0 && pipValuePerLot > 0) {
            positionSizeLotsCalc = riskAmountCalc / (stopLossPips * pipValuePerLot);
        }

        return {
            riskAmount: riskAmountCalc,
            positionSizeLots: positionSizeLotsCalc,
            positionSizeUnits: positionSizeLotsCalc * 100000,
        };
    }, [accountBalance, riskPercent, stopLossPips, pair]);
    
    const handleLogPending = () => {
        onLogPendingTrade({
            pair,
            // Maybe other details could be passed
        });
    };

    return (
        <Card className="max-w-md">
            <h2 className="text-lg font-semibold text-white mb-4">Position Size Calculator</h2>
            <div className="space-y-4">
                <LabeledInput label="Account Balance">
                    <input type="text" value={`$${accountBalance.toFixed(2)}`} readOnly className={`${baseInputClasses} text-gray-400`} />
                </LabeledInput>
                <div className="grid grid-cols-2 gap-4">
                    <LabeledInput label="Risk (%)">
                         <div className="relative">
                            <input type="number" step="0.1" value={riskPercent} onChange={e => setRiskPercent(parseFloat(e.target.value) || 0)} className={baseInputClasses}/>
                             {standardRisk && <button onClick={() => setRiskPercent(standardRisk)} className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-blue-400 hover:underline">Use Plan</button>}
                        </div>
                    </LabeledInput>
                     <LabeledInput label="Stop Loss (pips)">
                        <input type="number" value={stopLossPips} onChange={e => setStopLossPips(parseFloat(e.target.value) || 0)} className={baseInputClasses}/>
                    </LabeledInput>
                </div>
                <LabeledInput label="Currency Pair">
                    <select value={pair} onChange={e => setPair(e.target.value as keyof typeof MOCK_PIP_VALUES)} className={baseInputClasses}>
                        {Object.keys(MOCK_PIP_VALUES).map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                </LabeledInput>
            </div>
            <div className="mt-6 border-t border-gray-700 pt-6 space-y-4">
                <div className="flex justify-between items-center bg-gray-900/50 p-3 rounded-lg">
                    <span className="font-semibold">Risk Amount</span>
                    <span className="font-bold text-lg text-red-400">${riskAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center bg-gray-900/50 p-3 rounded-lg">
                    <span className="font-semibold">Position Size (Lots)</span>
                    <span className="font-bold text-lg text-blue-400">{positionSizeLots.toFixed(2)}</span>
                </div>
                 <div className="flex justify-between items-center bg-gray-900/50 p-3 rounded-lg">
                    <span className="font-semibold">Position Size (Units)</span>
                    <span className="font-bold text-lg text-blue-400">{positionSizeUnits.toLocaleString(undefined, {maximumFractionDigits: 0})}</span>
                </div>
            </div>
            <div className="mt-6">
                 <button onClick={handleLogPending} className="w-full flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200">
                    <PlusIcon className="w-5 h-5 mr-2" />
                    Log as Pending Trade
                 </button>
            </div>
        </Card>
    );
};