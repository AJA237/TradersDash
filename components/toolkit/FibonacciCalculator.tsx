
import React, { useState, useMemo } from 'react';
import { Card } from '../ui/Card';

const LabeledInput: React.FC<{ label: string; children: React.ReactNode; }> = ({ label, children }) => (
    <div>
        <label className="mb-1.5 text-sm font-medium text-gray-400 block">{label}</label>
        {children}
    </div>
);
const baseInputClasses = "bg-gray-700/50 border border-gray-600 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full";

const fibLevels = [
    { level: -0.618, name: "Extension" },
    { level: -0.272, name: "Extension" },
    { level: 0, name: "Start" },
    { level: 0.236, name: "Retracement" },
    { level: 0.382, name: "Retracement" },
    { level: 0.5, name: "Retracement" },
    { level: 0.618, name: "Retracement" },
    { level: 0.786, name: "Retracement" },
    { level: 1, name: "End" },
    { level: 1.272, name: "Extension" },
    { level: 1.618, name: "Extension" },
];

export const FibonacciCalculator: React.FC = () => {
    const [trend, setTrend] = useState<'Uptrend' | 'Downtrend'>('Uptrend');
    const [highPrice, setHighPrice] = useState(1.0850);
    const [lowPrice, setLowPrice] = useState(1.0700);

    const calculatedLevels = useMemo(() => {
        const range = highPrice - lowPrice;
        if (range <= 0) return [];

        return fibLevels.map(fib => {
            const price = trend === 'Uptrend' 
                ? highPrice - (range * fib.level)
                : lowPrice + (range * fib.level);
            
            const color = fib.level < 0 || fib.level > 1 ? 'text-blue-400' : (fib.level > 0.5 ? 'text-green-400' : 'text-yellow-400');

            return {
                level: `${(fib.level * 100).toFixed(1)}%`,
                price: price.toFixed(5),
                color: color,
            };
        });
    }, [trend, highPrice, lowPrice]);

    return (
        <Card className="max-w-md">
            <h2 className="text-lg font-semibold text-white mb-4">Fibonacci Calculator</h2>
            <div className="space-y-4">
                <LabeledInput label="Trend">
                    <div className="grid grid-cols-2 gap-2">
                        <button onClick={() => setTrend('Uptrend')} className={`py-2 rounded-md text-sm font-semibold transition-colors ${trend === 'Uptrend' ? 'bg-green-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>Uptrend</button>
                        <button onClick={() => setTrend('Downtrend')} className={`py-2 rounded-md text-sm font-semibold transition-colors ${trend === 'Downtrend' ? 'bg-red-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>Downtrend</button>
                    </div>
                </LabeledInput>
                <LabeledInput label="High Price">
                    <input type="number" step="0.00001" value={highPrice} onChange={e => setHighPrice(Number(e.target.value) || 0)} className={baseInputClasses} />
                </LabeledInput>
                <LabeledInput label="Low Price">
                    <input type="number" step="0.00001" value={lowPrice} onChange={e => setLowPrice(Number(e.target.value) || 0)} className={baseInputClasses} />
                </LabeledInput>
            </div>
            <div className="mt-6 border-t border-gray-700 pt-4">
                <h3 className="font-semibold mb-2">Calculated Levels</h3>
                <div className="space-y-1">
                    {calculatedLevels.map(level => (
                        <div key={level.level} className="flex justify-between text-sm p-1.5 rounded bg-gray-900/40">
                            <span className="font-medium text-gray-300">{level.level}</span>
                            <span className={`font-mono font-semibold ${level.color}`}>{level.price}</span>
                        </div>
                    ))}
                </div>
            </div>
        </Card>
    );
};
