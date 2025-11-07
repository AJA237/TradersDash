import React, { useMemo, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, AreaChart, Area } from 'recharts';
import { Card } from './ui/Card';
import { ArrowUpIcon, ArrowDownIcon } from './icons';
import { useAppSelector } from '../store/hooks';
import { RulesStatusWidget } from './dashboard/RulesStatusWidget';

interface KpiCardProps {
  title: string;
  value: string;
  trend: number;
  data: { value: number }[];
}

const KpiCard: React.FC<KpiCardProps> = ({ title, value, trend, data }) => (
  <Card className="flex flex-col justify-between">
    <div>
      <p className="text-sm text-gray-400">{title}</p>
      <div className="flex items-baseline space-x-2">
        <p className="text-2xl font-bold text-white">{value}</p>
        <div className={`flex items-center text-sm font-semibold ${trend >= 0 ? 'text-green-400' : 'text-red-400'}`}>
          {trend >= 0 ? <ArrowUpIcon className="w-4 h-4" /> : <ArrowDownIcon className="w-4 h-4" />}
          <span>{Math.abs(trend)}%</span>
        </div>
      </div>
    </div>
    <div className="h-12 mt-2 -mb-2 -mr-2">
        <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
                <Line type="monotone" dataKey="value" stroke={trend >= 0 ? "#4ade80" : "#f87171"} strokeWidth={2} dot={false} />
            </LineChart>
        </ResponsiveContainer>
    </div>
  </Card>
);

const MarketSessions: React.FC = () => {
    const rawSessions = [
        { name: 'Sydney', start: 22, end: 7, color: 'bg-purple-500' },
        { name: 'Tokyo', start: 0, end: 9, color: 'bg-red-500' },
        { name: 'London', start: 8, end: 17, color: 'bg-blue-500' },
        { name: 'New York', start: 13, end: 22, color: 'bg-green-500' },
    ];

    const [currentTime, setCurrentTime] = useState(new Date());

    React.useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 60000);
        return () => clearInterval(timer);
    }, []);
    
    const currentUTCHour = currentTime.getUTCHours() + currentTime.getUTCMinutes() / 60;

    const processedSessions = rawSessions.flatMap(session => {
        const isOvernight = session.end < session.start;
        const isLive = isOvernight 
            ? (currentUTCHour >= session.start || currentUTCHour < session.end)
            : (currentUTCHour >= session.start && currentUTCHour < session.end);

        if (isOvernight) {
            return [
                {
                    ...session,
                    key: `${session.name}-1`,
                    start: session.start,
                    end: 24,
                    isLive,
                    showLabel: true,
                },
                {
                    ...session,
                    key: `${session.name}-2`,
                    start: 0,
                    end: session.end,
                    isLive,
                    showLabel: false,
                }
            ];
        }
        return [{ ...session, key: session.name, isLive, showLabel: true }];
    });


    return (
        <Card>
            <h3 className="text-lg font-semibold text-white mb-3">Market Sessions (GMT)</h3>
            <div className="relative h-12 bg-gray-700/50 rounded-md overflow-hidden">
                {processedSessions.map(session => {
                    const duration = session.end - session.start;
                    if (duration <= 0) return null;
                    const width = (duration / 24) * 100;
                    const left = (session.start / 24) * 100;
                    
                    return (
                        <div 
                            key={session.key} 
                            style={{ left: `${left}%`, width: `${width}%` }} 
                            className={`absolute flex items-center justify-center p-2 transition-all duration-500 ease-in-out rounded-sm ${session.color} ${session.isLive ? 'opacity-90 top-0 h-full' : 'opacity-60 top-1/4 h-1/2'}`}
                        >
                           {session.showLabel && (
                               <span className={`font-bold text-white truncate ${session.isLive ? 'text-sm' : 'text-xs'}`}>{session.name}{session.isLive && ' - LIVE'}</span>
                           )}
                        </div>
                    );
                })}
                 <div className="absolute top-0 bottom-0 bg-yellow-400 w-0.5 z-10" style={{ left: `${(currentUTCHour / 24) * 100}%` }}>
                    <div className="absolute -top-1.5 -translate-x-1/2 w-4 h-4 bg-yellow-400 rounded-full border-2 border-gray-900"></div>
                 </div>
            </div>
        </Card>
    );
}

export const Dashboard: React.FC = () => {
  const { trades, swot, tradingAccounts, activeTradingAccountId } = useAppSelector((state) => state.data);
  const activeTradingAccount = tradingAccounts.find(a => a.id === activeTradingAccountId);
  const [chartMode, setChartMode] = useState<'time' | 'trades'>('time');

  const { kpiData, chartData } = useMemo(() => {
    if (!trades || trades.length === 0 || !activeTradingAccount) {
        const emptyState = { kpiData: { winRate: 0, totalPnl: 0, avgRr: 0, totalTrades: 0, pnlHistory: [], netPnl: 0 }, chartData: [] };
        emptyState.kpiData.totalPnl = activeTradingAccount?.startingBalance || 0;
        return emptyState;
    }
    
    const sortedTrades = [...trades].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    let cumulativePnl = activeTradingAccount.startingBalance;
    let highWaterMark = activeTradingAccount.startingBalance;
    const wins = sortedTrades.filter(t => t.result === 'Win').length;
    const losses = sortedTrades.filter(t => t.result === 'Loss').length;
    
    const chartDataProcessed = sortedTrades.map((trade, index) => {
        cumulativePnl += (trade.pnl || 0);
        if (cumulativePnl > highWaterMark) {
            highWaterMark = cumulativePnl;
        }
        return {
            name: chartMode === 'time' ? new Date(trade.date).toLocaleDateString() : `Trade ${index + 1}`,
            pnl: cumulativePnl,
            highWaterMark: highWaterMark,
        };
    });

    const netPnl = cumulativePnl - activeTradingAccount.startingBalance;
    const winRate = wins + losses > 0 ? (wins / (wins + losses)) * 100 : 0;
    const totalRr = sortedTrades
        .filter(t => t.result === 'Win' || t.result === 'Loss')
        .reduce((acc, t) => {
            const parts = (t.rr || '1:0').split(':');
            const rValue = parseFloat(parts[1]) || 0;
            return t.result === 'Win' ? acc + rValue : acc - 1;
        }, 0);
    const avgRr = totalRr / sortedTrades.length || 0;

    const pnlHistory = sortedTrades.map(t => ({ value: (t.pnl || 0) }));


    return {
      kpiData: {
        winRate,
        totalPnl: cumulativePnl,
        avgRr,
        totalTrades: trades.length,
        pnlHistory,
        netPnl
      },
      chartData: chartDataProcessed,
    };
  }, [trades, chartMode, activeTradingAccount]);

  if (!swot) {
      return <div>Loading analysis...</div>
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white">Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KpiCard title="Win Rate" value={`${kpiData.winRate.toFixed(1)}%`} trend={2} data={kpiData.pnlHistory.slice(-20)} />
        <KpiCard title="Account Balance" value={`$${kpiData.totalPnl.toFixed(2)}`} trend={kpiData.netPnl >= 0 ? 1 : -1} data={kpiData.pnlHistory.slice(-20)} />
        <KpiCard title="Average R:R" value={`1:${kpiData.avgRr.toFixed(2)}`} trend={0.5} data={kpiData.pnlHistory.slice(-20)} />
        <KpiCard title="Total Trades" value={`${kpiData.totalTrades}`} trend={5} data={kpiData.pnlHistory.slice(-20)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
            <Card>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-lg font-semibold text-white">Equity Curve</h2>
                    <div className="flex space-x-2 bg-gray-700/50 p-1 rounded-lg">
                        <button onClick={() => setChartMode('time')} className={`px-3 py-1 text-xs rounded-md ${chartMode === 'time' ? 'bg-blue-600 text-white' : 'text-gray-400'}`}>Time</button>
                        <button onClick={() => setChartMode('trades')} className={`px-3 py-1 text-xs rounded-md ${chartMode === 'trades' ? 'bg-blue-600 text-white' : 'text-gray-400'}`}>Trades</button>
                    </div>
                </div>
                <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} stroke="#4B5563"/>
                    <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis domain={['dataMin', 'dataMax']} stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
                    <Tooltip 
                        contentStyle={{ 
                            backgroundColor: 'rgba(31, 41, 55, 0.8)', 
                            borderColor: '#4B5563', 
                            borderRadius: '0.5rem'
                        }} 
                        labelStyle={{ color: '#F9FAFB', fontWeight: 'bold' }}
                    />
                    <defs>
                        <linearGradient id="colorPnl" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorDrawdown" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                        </linearGradient>
                    </defs>
                    <Area type="monotone" dataKey="highWaterMark" stroke="none" fill="url(#colorDrawdown)" />
                    <Area type="monotone" dataKey="pnl" stroke="#3b82f6" strokeWidth={2} fill="url(#colorPnl)" name="Balance" />
                    </AreaChart>
                </ResponsiveContainer>
                </div>
            </Card>
        </div>
        <div className="space-y-6">
            <RulesStatusWidget />
            <Card>
                <h3 className="text-lg font-semibold text-white mb-2">Mental Nudge</h3>
                <div className="space-y-2">
                    <p className="text-sm"><span className="font-semibold text-green-400">Strength:</span> {swot.strengths.split('\n')[0]}</p>
                    <p className="text-sm"><span className="font-semibold text-red-400">Weakness:</span> {swot.weaknesses.split('\n')[0]}</p>
                </div>
            </Card>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-1 gap-6">
        <MarketSessions />
      </div>

    </div>
  );
};