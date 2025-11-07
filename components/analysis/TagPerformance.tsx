

import React, { useMemo, useState } from 'react';
import { Card } from '../ui/Card';
import { useAppSelector } from '../../store/hooks';

interface TagData {
    tag: string;
    trades: number;
    winRate: number;
    pnl: number;
    avgRr: number;
}

const TagPerformanceTable: React.FC<{ data: TagData[], title: string }> = ({ data, title }) => (
    <div>
        <h3 className="text-base font-semibold text-gray-300 mb-3">{title}</h3>
        {data.length > 0 ? (
        <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
                <thead className="text-xs text-gray-400 uppercase bg-gray-700/30">
                    <tr>
                        <th className="px-4 py-2">Tag</th>
                        <th className="px-4 py-2 text-right">Trades</th>
                        <th className="px-4 py-2 text-right">Win Rate</th>
                        <th className="px-4 py-2 text-right">Total P&L</th>
                        <th className="px-4 py-2 text-right">Avg R:R</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-700/50">
                    {data.map(item => (
                        <tr key={item.tag}>
                            <td className="px-4 py-2 font-medium">{item.tag}</td>
                            <td className="px-4 py-2 text-right">{item.trades}</td>
                            <td className="px-4 py-2 text-right">{item.winRate.toFixed(1)}%</td>
                            <td className={`px-4 py-2 text-right font-semibold ${item.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                ${item.pnl.toFixed(2)}
                            </td>
                            <td className="px-4 py-2 text-right">{item.avgRr.toFixed(2)}R</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
        ) : <p className="text-sm text-gray-500">No tags used yet.</p>}
    </div>
);

export const TagPerformance: React.FC = () => {
    const { trades, userSettings } = useAppSelector(state => state.data);
    const [tagType, setTagType] = useState<'mindset' | 'strategy'>('mindset');

    const performanceData = useMemo(() => {
        if (!trades || trades.length === 0 || !userSettings) {
            return { mindset: [], strategy: [] };
        }

        const calculateStats = (tagsToAnalyze: string[], getTagsFromTrade: (trade: any) => string[]): TagData[] => {
            const tagMap = new Map<string, { trades: number; wins: number; pnl: number; totalR: number }>();
            
            for (const tag of tagsToAnalyze) {
                tagMap.set(tag, { trades: 0, wins: 0, pnl: 0, totalR: 0 });
            }

            for (const trade of trades) {
                const tradeTags = getTagsFromTrade(trade);
                for (const tag of tradeTags) {
                    if (tagMap.has(tag)) {
                        const stats = tagMap.get(tag)!;
                        stats.trades++;
                        stats.pnl += (trade.pnl || 0);
                        if (trade.result === 'Win') stats.wins++;

                        const rrParts = (trade.rr || '1:0').split(':');
                        const rValue = parseFloat(rrParts[1]) || 0;
                        if(trade.result === 'Win') stats.totalR += rValue;
                        if(trade.result === 'Loss') stats.totalR -= 1;
                    }
                }
            }
            
            return Array.from(tagMap.entries())
                .map(([tag, stats]) => ({
                    tag,
                    trades: stats.trades,
                    winRate: stats.trades > 0 ? (stats.wins / stats.trades) * 100 : 0,
                    pnl: stats.pnl,
                    avgRr: stats.trades > 0 ? stats.totalR / stats.trades : 0,
                }))
                .filter(item => item.trades > 0)
                .sort((a, b) => b.pnl - a.pnl);
        };

        // Fix: Use optional chaining to safely access journal settings properties.
        const mindset = calculateStats(userSettings.journalSettings?.mindsetTags || [], trade => trade.mindsetTags || []);
        const strategy = calculateStats(userSettings.journalSettings?.confirmationTags || [], trade => trade.strategyChecklist || []);

        return { mindset, strategy };
    }, [trades, userSettings]);

    return (
        <Card>
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-white">Tag Performance</h2>
                 <div className="flex space-x-1 bg-gray-700/50 p-1 rounded-lg">
                    <button onClick={() => setTagType('mindset')} className={`px-3 py-1 text-xs rounded-md ${tagType === 'mindset' ? 'bg-blue-600 text-white' : 'text-gray-400'}`}>Mindset</button>
                    <button onClick={() => setTagType('strategy')} className={`px-3 py-1 text-xs rounded-md ${tagType === 'strategy' ? 'bg-blue-600 text-white' : 'text-gray-400'}`}>Strategy</button>
                </div>
            </div>
            
            {tagType === 'mindset' && <TagPerformanceTable data={performanceData.mindset} title="Mindset Tag Breakdown" />}
            {tagType === 'strategy' && <TagPerformanceTable data={performanceData.strategy} title="Strategy Tag Breakdown" />}
            
        </Card>
    );
};