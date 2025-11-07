
import React, { useState } from 'react';
import type { Trade } from '../../types';
import { Card } from '../ui/Card';
import { PlusIcon } from '../icons';

const LabeledInput: React.FC<{ label: string; children: React.ReactNode; className?: string, subLabel?: string }> = ({ label, children, className, subLabel }) => (
  <div className={`flex flex-col ${className}`}>
    <div className="flex justify-between items-baseline">
        <label className="mb-1.5 text-sm font-medium text-gray-400">{label}</label>
        {subLabel && <span className="text-xs text-gray-500">{subLabel}</span>}
    </div>
    {children}
  </div>
);

const baseInputClasses = "bg-gray-700/50 border border-gray-600 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full";

const MOCK_CURRENT_PRICES = {
    'EUR/USD': 1.0715, 'GBP/USD': 1.2540, 'USD/JPY': 155.80, 'AUD/USD': 0.6650, 'USD/CAD': 1.3620,
};

interface RRCalculatorProps {
    onLogPendingTrade: (pendingTrade: Partial<Trade>) => void;
}

export const RRCalculator: React.FC<RRCalculatorProps> = ({ onLogPendingTrade }) => {
    const [direction, setDirection] = useState<'Buy' | 'Sell'>('Buy');
    const [entryPrice, setEntryPrice] = useState(1.07150);
    const [stopLossPrice, setStopLossPrice] = useState(1.07000);
    const [takeProfitPrice, setTakeProfitPrice] = useState(1.07900);

    const pipMultiplier = 10000;
    const riskPips = Math.abs(entryPrice - stopLossPrice) * pipMultiplier;
    const rewardPips = Math.abs(takeProfitPrice - entryPrice) * pipMultiplier;
    const rrRatio = riskPips > 0 ? rewardPips / riskPips : 0;
    
    const handleLogPending = () => {
        onLogPendingTrade({
            direction,
            pair: 'EUR/USD',
            rr: `1:${rrRatio.toFixed(2)}`,
        });
    };

    return (
        <Card className="max-w-md">
             <h2 className="text-lg font-semibold text-white mb-4">R:R Level Calculator</h2>
            <div className="space-y-4">
                <LabeledInput label="Direction">
                    <div className="grid grid-cols-2 gap-2">
                        <button onClick={() => setDirection('Buy')} className={`py-2 rounded-md text-sm font-semibold transition-colors ${direction === 'Buy' ? 'bg-green-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>Buy</button>
                        <button onClick={() => setDirection('Sell')} className={`py-2 rounded-md text-sm font-semibold transition-colors ${direction === 'Sell' ? 'bg-red-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>Sell</button>
                    </div>
                </LabeledInput>
                <LabeledInput label="Entry Price">
                     <div className="relative">
                        <input type="number" step="0.0001" value={entryPrice} onChange={e => setEntryPrice(parseFloat(e.target.value) || 0)} className={baseInputClasses}/>
                        <button onClick={() => setEntryPrice(MOCK_CURRENT_PRICES['EUR/USD'])} className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-blue-400 hover:underline">Use Market</button>
                    </div>
                </LabeledInput>
                <LabeledInput label="Stop Loss Price" subLabel={`${riskPips.toFixed(1)} Pips`}>
                     <input type="number" step="0.0001" value={stopLossPrice} onChange={e => setStopLossPrice(parseFloat(e.target.value) || 0)} className={baseInputClasses}/>
                </LabeledInput>
                <LabeledInput label="Take Profit Price" subLabel={`${rewardPips.toFixed(1)} Pips`}>
                     <input type="number" step="0.0001" value={takeProfitPrice} onChange={e => setTakeProfitPrice(parseFloat(e.target.value) || 0)} className={baseInputClasses}/>
                </LabeledInput>
            </div>
             <div className="mt-6 border-t border-gray-700 pt-6 space-y-2 text-center">
                <p className="text-sm text-gray-400">R:R RATIO</p>
                <p className="text-4xl font-bold text-blue-400">1 : {rrRatio.toFixed(2)}</p>
                <div className="w-full h-4 flex rounded-full overflow-hidden bg-gray-700 mt-2">
                    <div className="bg-red-500" style={{ width: `${(1 / (1 + rrRatio)) * 100}%`}}></div>
                    <div className="bg-green-500" style={{ width: `${(rrRatio / (1 + rrRatio)) * 100}%`}}></div>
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
