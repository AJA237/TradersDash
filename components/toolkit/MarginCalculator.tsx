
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

const MOCK_CURRENT_PRICES = {
    'EUR/USD': 1.0715, 'GBP/USD': 1.2540, 'USD/JPY': 155.80, 'AUD/USD': 0.6650, 'USD/CAD': 1.3620,
};

export const MarginCalculator: React.FC = () => {
    const { tradingAccounts, activeTradingAccountId } = useAppSelector(state => state.data);
    const activeTradingAccount = tradingAccounts.find(a => a.id === activeTradingAccountId);
    const [pair, setPair] = useState<keyof typeof MOCK_CURRENT_PRICES>('EUR/USD');
    const [leverage, setLeverage] = useState(30);
    const [positionSize, setPositionSize] = useState(1.0); // In lots

    const requiredMargin = useMemo(() => {
        const marketPrice = MOCK_CURRENT_PRICES[pair];
        const contractSize = 100000;
        const notionalValue = marketPrice * positionSize * contractSize;
        
        if (pair.startsWith('USD/')) {
            const notionalValueInUSD = positionSize * contractSize;
            return notionalValueInUSD / leverage;
        }

        return notionalValue / leverage;
    }, [pair, leverage, positionSize]);

    return (
        <Card className="max-w-md">
            <h2 className="text-lg font-semibold text-white mb-4">Margin Calculator</h2>
            <div className="space-y-4">
                <LabeledInput label="Account Currency">
                    <input type="text" value={activeTradingAccount?.currency || 'USD'} readOnly className={`${baseInputClasses} text-gray-400`} />
                </LabeledInput>
                <LabeledInput label="Currency Pair">
                    <select value={pair} onChange={e => setPair(e.target.value as keyof typeof MOCK_CURRENT_PRICES)} className={baseInputClasses}>
                        {Object.keys(MOCK_CURRENT_PRICES).map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                </LabeledInput>
                <LabeledInput label="Leverage (e.g., 30 for 1:30)">
                    <select value={leverage} onChange={e => setLeverage(Number(e.target.value) || 0)} className={baseInputClasses}>
                        <option value={10}>1:10</option>
                        <option value={20}>1:20</option>
                        <option value={30}>1:30</option>
                        <option value={50}>1:50</option>
                        <option value={100}>1:100</option>
                    </select>
                </LabeledInput>
                <LabeledInput label="Position Size (Lots)">
                    <input type="number" step="0.01" value={positionSize} onChange={e => setPositionSize(Number(e.target.value) || 0)} className={baseInputClasses} />
                </LabeledInput>
            </div>
            <div className="mt-6 border-t border-gray-700 pt-6 text-center">
                 <p className="text-sm text-gray-400">REQUIRED MARGIN</p>
                 <p className="text-4xl font-bold text-blue-400">
                    {requiredMargin.toLocaleString('en-US', { style: 'currency', currency: activeTradingAccount?.currency || 'USD' })}
                 </p>
            </div>
        </Card>
    );
};