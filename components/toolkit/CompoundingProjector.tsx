import React, { useState, useMemo, useEffect } from 'react';
import { ResponsiveContainer, LineChart, CartesianGrid, XAxis, YAxis, Tooltip, Line } from 'recharts';
import { useAppSelector } from '../../store/hooks';
import { Card } from '../ui/Card';

const LabeledInput: React.FC<{ label: string; children: React.ReactNode; className?: string }> = ({ label, children, className }) => (
  <div className={`flex flex-col ${className}`}>
    <label className="mb-1.5 text-sm font-medium text-gray-400">{label}</label>
    {children}
  </div>
);
const baseInputClasses = "bg-gray-700/50 border border-gray-600 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full";


export const CompoundingProjector: React.FC = () => {
    const { trades, tradingAccounts, activeTradingAccountId } = useAppSelector(state => state.data);
    const activeTradingAccount = tradingAccounts.find(a => a.id === activeTradingAccountId);
    
    const startingCapital = activeTradingAccount?.startingBalance;
    const [startBalance, setStartBalance] = useState(startingCapital || 100000);
    const [gainPerPeriod, setGainPerPeriod] = useState(4.2);
    const [periodType, setPeriodType] = useState<'Weekly' | 'Monthly'>('Monthly');
    const [numPeriods, setNumPeriods] = useState(12);

    useEffect(() => {
        if (startingCapital !== undefined) {
            setStartBalance(startingCapital);
        }
    }, [startingCapital]);

    const historicalGain = useMemo(() => {
        if (!trades || trades.length < 2 || startingCapital === undefined) return 0;
        if (startingCapital === 0) return 0; // Prevent division by zero

        const sortedTrades = [...trades].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        const totalPnl = sortedTrades.reduce((acc, t) => acc + (t.pnl || 0), 0);
        const firstDate = new Date(sortedTrades[0].date);
        const lastDate = new Date(sortedTrades[sortedTrades.length - 1].date);
        
        const timeDiff = lastDate.getTime() - firstDate.getTime();
        const daysInPeriod = Math.max(timeDiff / (1000 * 3600 * 24), 1);
        
        const avgDailyReturn = (totalPnl / startingCapital) / daysInPeriod;
        const avgMonthlyGain = avgDailyReturn * 30.44 * 100;
        
        return avgMonthlyGain;
    }, [trades, startingCapital]);

    const projectionData = useMemo(() => {
        const data = [];
        let currentBalance = startBalance;
        for (let i = 1; i <= numPeriods; i++) {
            const gainAmount = currentBalance * (gainPerPeriod / 100);
            const endBalance = currentBalance + gainAmount;
            data.push({ period: i, start: currentBalance, gain: gainAmount, end: endBalance });
            currentBalance = endBalance;
        }
        return data;
    }, [startBalance, gainPerPeriod, numPeriods]);
    
    const totalProjectedValue = projectionData.length > 0 ? projectionData[projectionData.length - 1].end : startBalance;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1 h-fit">
                <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Projection Inputs</h3>
                    <LabeledInput label="Starting Balance ($)">
                        <input type="number" value={startBalance} onChange={e => setStartBalance(parseFloat(e.target.value) || 0)} className={baseInputClasses} />
                    </LabeledInput>
                     <LabeledInput label={`Gain per ${periodType.slice(0, -2)} (%)`}>
                        <div className="relative">
                            <input type="number" value={gainPerPeriod} onChange={e => setGainPerPeriod(parseFloat(e.target.value) || 0)} className={baseInputClasses} />
                            {historicalGain > 0 && <button onClick={() => setGainPerPeriod(historicalGain)} className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-blue-400 hover:underline">Use Avg ({historicalGain.toFixed(1)}%)</button>}
                        </div>
                    </LabeledInput>
                    <LabeledInput label="Period">
                       <select value={periodType} onChange={e => setPeriodType(e.target.value as any)} className={baseInputClasses}>
                           <option>Weekly</option>
                           <option>Monthly</option>
                       </select>
                    </LabeledInput>
                    <LabeledInput label="Number of Periods">
                       <input type="number" value={numPeriods} onChange={e => setNumPeriods(parseInt(e.target.value) || 0)} className={baseInputClasses} />
                    </LabeledInput>
                </div>
            </Card>
            <div className="lg:col-span-2 space-y-4">
                <Card>
                    <p className="text-sm text-gray-400">TOTAL PROJECTED VALUE</p>
                    <p className="text-4xl font-bold text-blue-400">${totalProjectedValue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</p>
                </Card>
                 <Card className="h-[400px] flex flex-col">
                    <div className="overflow-y-auto flex-1">
                        <table className="w-full text-left text-sm">
                            <thead className="sticky top-0 bg-gray-800">
                                <tr>
                                    <th className="p-2">Period</th>
                                    <th className="p-2">Start Balance</th>
                                    <th className="p-2">Gain ($)</th>
                                    <th className="p-2">End Balance</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-700/50">
                                {projectionData.map(p => (
                                    <tr key={p.period}>
                                        <td className="p-2">{p.period}</td>
                                        <td className="p-2">${p.start.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                                        <td className="p-2 text-green-400">+${p.gain.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                                        <td className="p-2 font-semibold">${p.end.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
                <Card className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={projectionData}>
                            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} stroke="#4B5563"/>
                            <XAxis dataKey="period" stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                            <YAxis stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${(Number(value)/1000)}k`} />
                            <Tooltip 
                                contentStyle={{ backgroundColor: 'rgba(31, 41, 55, 0.8)', borderColor: '#4B5563' }} 
                                formatter={(value) => `$${Number(value).toLocaleString()}`}
                            />
                            <Line type="monotone" dataKey="end" name="Balance" stroke="#3b82f6" strokeWidth={2} dot={false} />
                        </LineChart>
                    </ResponsiveContainer>
                </Card>
            </div>
        </div>
    );
};