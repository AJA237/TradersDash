
import React, { useState, useMemo } from 'react';
import { Card } from '../ui/Card';

const LabeledInput: React.FC<{ label: string; children: React.ReactNode; }> = ({ label, children }) => (
    <div>
        <label className="mb-1.5 text-sm font-medium text-gray-400 block">{label}</label>
        {children}
    </div>
);
const baseInputClasses = "bg-gray-700/50 border border-gray-600 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full";

const MOCK_PIP_VALUES = {
    'EUR/USD': 10, 'GBP/USD': 10, 'USD/JPY': 9.25, 'AUD/USD': 10, 'USD/CAD': 7.85,
};

export const ProfitLossCalculator: React.FC = () => {
    const [direction, setDirection] = useState<'Buy' | 'Sell'>('Buy');
    const [pair, setPair] = useState<keyof typeof MOCK_PIP_VALUES>('EUR/USD');
    const [positionSize, setPositionSize] = useState(1.0); // In lots
    const [entryPrice, setEntryPrice] = useState(1.07150);
    const [closePrice, setClosePrice] = useState(1.07650);

    const { pips, pnl } = useMemo(() => {
        const pip_multiplier = pair.includes('JPY') ? 100 : 10000;
        let pips_moved = 0;

        if (direction === 'Buy') {
            pips_moved = (closePrice - entryPrice) * pip_multiplier;
        } else {
            pips_moved = (entryPrice - closePrice) * pip_multiplier;
        }

        const valuePerPip = MOCK_PIP_VALUES[pair] * positionSize;
        const totalPnl = pips_moved * valuePerPip;

        return { pips: pips_moved, pnl: totalPnl };
    }, [direction, pair, positionSize, entryPrice, closePrice]);

    return (
        <Card className="max-w-md">
            <h2 className="text-lg font-semibold text-white mb-4">Profit & Loss Calculator</h2>
            <div className="space-y-4">
                 <LabeledInput label="Direction">
                    <div className="grid grid-cols-2 gap-2">
                        <button onClick={() => setDirection('Buy')} className={`py-2 rounded-md text-sm font-semibold transition-colors ${direction === 'Buy' ? 'bg-green-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>Buy</button>
                        <button onClick={() => setDirection('Sell')} className={`py-2 rounded-md text-sm font-semibold transition-colors ${direction === 'Sell' ? 'bg-red-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>Sell</button>
                    </div>
                </LabeledInput>
                <LabeledInput label="Currency Pair">
                    <select value={pair} onChange={e => setPair(e.target.value as keyof typeof MOCK_PIP_VALUES)} className={baseInputClasses}>
                        {Object.keys(MOCK_PIP_VALUES).map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                </LabeledInput>
                <LabeledInput label="Position Size (Lots)">
                    <input type="number" step="0.01" value={positionSize} onChange={e => setPositionSize(Number(e.target.value) || 0)} className={baseInputClasses} />
                </LabeledInput>
                <LabeledInput label="Entry Price">
                    <input type="number" step="0.00001" value={entryPrice} onChange={e => setEntryPrice(Number(e.target.value) || 0)} className={baseInputClasses} />
                </LabeledInput>
                 <LabeledInput label="Close Price">
                    <input type="number" step="0.00001" value={closePrice} onChange={e => setClosePrice(Number(e.target.value) || 0)} className={baseInputClasses} />
                </LabeledInput>
            </div>
            <div className="mt-6 border-t border-gray-700 pt-6 grid grid-cols-2 gap-4 text-center">
                 <div>
                    <p className="text-sm text-gray-400">PIPS</p>
                    <p className={`text-3xl font-bold ${pips >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {pips.toFixed(1)}
                    </p>
                 </div>
                 <div>
                    <p className="text-sm text-gray-400">PROFIT/LOSS</p>
                    <p className={`text-3xl font-bold ${pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {pnl.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
                    </p>
                 </div>
            </div>
        </Card>
    );
};
