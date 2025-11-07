import React, { useMemo } from 'react';
import { Card } from '../ui/Card';
import { useAppSelector } from '../../store/hooks';
import { ShieldAlertIcon, ShieldIcon } from '../icons';

const RuleItem: React.FC<{ title: string; status: 'ok' | 'warn' | 'breached'; description: string }> = ({ title, status, description }) => {
    const icon = status === 'breached' ? <ShieldAlertIcon className="w-6 h-6 text-red-400" /> : <ShieldIcon className="w-6 h-6 text-green-400" />;
    const textColor = status === 'breached' ? 'text-red-300' : 'text-gray-300';

    return (
        <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">{icon}</div>
            <div>
                <p className={`font-semibold ${textColor}`}>{title}</p>
                <p className="text-sm text-gray-400">{description}</p>
            </div>
        </div>
    );
};

export const RulesStatusWidget: React.FC = () => {
    const { trades, userSettings, tradingAccounts, activeTradingAccountId } = useAppSelector(state => state.data);
    const activeTradingAccount = tradingAccounts.find(a => a.id === activeTradingAccountId);

    const rulesStatus = useMemo(() => {
        // Fix: Use optional chaining to safely access plan properties which might be undefined.
        const plan = userSettings?.tradingPlan;
        const maxDailyLoss = plan?.maxDailyLoss || 0;
        const maxConsecutiveLosses = plan?.maxConsecutiveLosses || 0;

        if (!userSettings || !activeTradingAccount || trades.length === 0) {
            return {
                dailyLoss: { status: 'ok' as const, value: 0, limit: maxDailyLoss },
                consecutiveLosses: { status: 'ok' as const, value: 0, limit: maxConsecutiveLosses },
            };
        }
        
        const today = new Date().toISOString().split('T')[0];
        const todayTrades = trades.filter(t => t.date.startsWith(today));
        const todayPnl = todayTrades.reduce((acc, t) => acc + (t.pnl || 0), 0);

        const totalBalance = activeTradingAccount.startingBalance + trades.filter(t => !t.date.startsWith(today)).reduce((acc, t) => acc + (t.pnl || 0), 0);
        const dailyLossPct = totalBalance > 0 ? (Math.abs(Math.min(0, todayPnl)) / totalBalance) * 100 : 0;

        let consecutiveLosses = 0;
        const sortedTradesByDate = [...trades].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        for (const trade of sortedTradesByDate) {
            if (trade.result === 'Loss') {
                consecutiveLosses++;
            } else {
                break;
            }
        }

        return {
            dailyLoss: {
                status: dailyLossPct > maxDailyLoss ? 'breached' as const : (dailyLossPct > maxDailyLoss * 0.75 ? 'warn' as const : 'ok' as const),
                value: dailyLossPct,
                limit: maxDailyLoss
            },
            consecutiveLosses: {
                status: consecutiveLosses >= maxConsecutiveLosses ? 'breached' as const : (consecutiveLosses === maxConsecutiveLosses - 1 ? 'warn' as const : 'ok' as const),
                value: consecutiveLosses,
                limit: maxConsecutiveLosses
            }
        };

    }, [trades, userSettings, activeTradingAccount]);

    return (
        <Card>
            <h3 className="text-lg font-semibold text-white mb-3">Risk Rules Status</h3>
            <div className="space-y-4">
                <RuleItem 
                    title="Max Daily Loss"
                    status={rulesStatus.dailyLoss.status}
                    description={`Today's loss: ${rulesStatus.dailyLoss.value.toFixed(1)}% / ${rulesStatus.dailyLoss.limit}%`}
                />
                <RuleItem 
                    title="Max Consecutive Losses"
                    status={rulesStatus.consecutiveLosses.status}
                    description={`${rulesStatus.consecutiveLosses.value} in a row / ${rulesStatus.consecutiveLosses.limit} allowed`}
                />
            </div>
        </Card>
    );
};