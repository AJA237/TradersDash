
import React, { useState, useMemo } from 'react';
import { Card } from '../ui/Card';
import { useAppSelector } from '../../store/hooks';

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

export const PipValueCalculator: React.FC = () => {
    const { tradingAccounts, activeTradingAccountId } = useAppSelector(state => state.data);
    const activeTradingAccount = tradingAccounts.find(a => a.id === activeTradingAccountId);
    const [pair, setPair] = useState<keyof typeof MOCK_PIP_VALUES>('EUR/USD');
    const [positionSize, setPositionSize] = useState(1.0); // In lots

    const pipValue = useMemo(() => {
        const valuePerLot = MOCK_PIP_VALUES[pair];
        return valuePerLot * positionSize;
    }, [pair, positionSize]);

    return (
        <Card className="max-w-md">
            <h2 className="text-lg font-semibold text-white mb-4">Pip Value Calculator</h2>
            <p className="text-sm text-gray-400 mb-4">Calculates the value of a single pip for a given position size. Based on standard lots (100,000 units).</p>
            <div className="space-y-4">
                <LabeledInput label="Account Currency">
                    <input type="text" value={activeTradingAccount?.currency || 'USD'} readOnly className={`${baseInputClasses} text-gray-400`} />
                </LabeledInput>
                <LabeledInput label="Currency Pair">
                    <select value={pair} onChange={e => setPair(e.target.value as keyof typeof MOCK_PIP_VALUES)} className={baseInputClasses}>
                        {Object.keys(MOCK_PIP_VALUES).map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                </LabeledInput>
                <LabeledInput label="Position Size (Lots)">
                    <input type="number" step="0.01" value={positionSize} onChange={e => setPositionSize(Number(e.target.value) || 0)} className={baseInputClasses} />
                </LabeledInput>
            </div>
            <div className="mt-6 border-t border-gray-700 pt-6 text-center">
                 <p className="text-sm text-gray-400">PIP VALUE</p>
                 <p className="text-4xl font-bold text-blue-400">
                    {pipValue.toLocaleString('en-US', { style: 'currency', currency: activeTradingAccount?.currency || 'USD' })}
                 </p>
            </div>
        </Card>
    );
};