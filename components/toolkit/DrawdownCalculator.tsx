import React, { useMemo } from 'react';
import { Card } from '../ui/Card';
import { useAppSelector } from '../../store/hooks';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, ReferenceArea } from 'recharts';


const StatCard: React.FC<{label: string, value: string, color?: string}> = ({label, value, color = 'text-blue-400'}) => (
    <div className="bg-gray-700/50 p-4 rounded-lg text-center">
        <p className="text-sm text-gray-400">{label}</p>
        <p className={`text-2xl font-bold ${color}`}>{value}</p>
    </div>
);


export const DrawdownCalculator: React.FC = () => {
    const { trades, tradingAccounts, activeTradingAccountId } = useAppSelector(state => state.data);
    const activeTradingAccount = tradingAccounts.find(a => a.id === activeTradingAccountId);

    const { chartData, maxDrawdown, peak, trough, peakIndex, troughIndex } = useMemo(() => {
        if (!trades || trades.length === 0 || !activeTradingAccount) {
            return { chartData: [], maxDrawdown: { amount: 0, percent: 0 }, peak: 0, trough: 0, peakIndex: 0, troughIndex: 0 };
        }

        const sortedTrades = [...trades].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        let cumulativePnl = activeTradingAccount.startingBalance;
        
        const equityCurve = sortedTrades.map((trade, index) => {
            cumulativePnl += (trade.pnl || 0);
            return { index: index + 1, balance: cumulativePnl };
        });

        equityCurve.unshift({ index: 0, balance: activeTradingAccount.startingBalance });

        let peak = activeTradingAccount.startingBalance;
        let peakIdx = 0;
        let maxDd = 0;
        let trough = activeTradingAccount.startingBalance;
        let finalPeak = peak;
        let finalTrough = trough;
        let finalPeakIndex = 0;
        let finalTroughIndex = 0;

        for(let i = 0; i < equityCurve.length; i++) {
            if (equityCurve[i].balance > peak) {
                peak = equityCurve[i].balance;
                peakIdx = i;
            }
            const drawdown = peak - equityCurve[i].balance;
            if (drawdown > maxDd) {
                maxDd = drawdown;
                finalPeak = peak;
                finalTrough = equityCurve[i].balance;
                finalPeakIndex = peakIdx;
                finalTroughIndex = i;
            }
        }
        
        const maxDrawdownPercent = finalPeak > 0 ? (maxDd / finalPeak) * 100 : 0;
        
        return { 
            chartData: equityCurve,
            maxDrawdown: { amount: maxDd, percent: maxDrawdownPercent },
            peak: finalPeak,
            trough: finalTrough,
            peakIndex: finalPeakIndex,
            troughIndex: finalTroughIndex,
        };
    }, [trades, activeTradingAccount]);

    if (!trades || trades.length === 0) {
        return <Card><p className="text-gray-400">Not enough trade data to calculate drawdown.</p></Card>
    }

    return (
        <div className="space-y-6">
             <h2 className="text-lg font-semibold text-white">Drawdown Analysis</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard label="Max Drawdown" value={`-$${maxDrawdown.amount.toFixed(2)}`} color="text-red-400"/>
                <StatCard label="Max Drawdown %" value={`${maxDrawdown.percent.toFixed(2)}%`} color="text-red-400"/>
                <StatCard label="Equity Peak" value={`$${peak.toFixed(2)}`} color="text-green-400"/>
                <StatCard label="Equity Trough" value={`$${trough.toFixed(2)}`} />
            </div>
            <Card>
                <h3 className="font-semibold mb-4">Equity Curve with Max Drawdown</h3>
                <div className="h-96">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <defs>
                                <linearGradient id="colorEquity" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <YAxis domain={['dataMin - 100', 'dataMax + 100']} stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
                            <XAxis dataKey="index" name="Trade #" stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                            <Tooltip 
                                contentStyle={{ backgroundColor: 'rgba(31, 41, 55, 0.8)', borderColor: '#4B5563', borderRadius: '0.5rem' }}
                                labelStyle={{ color: '#F9FAFB', fontWeight: 'bold' }}
                                formatter={(value: number) => `$${value.toFixed(2)}`}
                            />
                            <Area type="monotone" dataKey="balance" stroke="#3b82f6" strokeWidth={2} fill="url(#colorEquity)" name="Balance" />
                            <ReferenceArea x1={peakIndex} x2={troughIndex} y1={trough} y2={peak} stroke="red" strokeOpacity={0.5} fill="red" fillOpacity={0.1} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </Card>
        </div>
    );
};