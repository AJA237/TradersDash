import React, { useState, useMemo } from 'react';
import type { Trade } from '../types';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { setJournalFilter, setJournalDateFilter } from '../store/appSlice';
import { Card } from './ui/Card';
import { PlusIcon, SearchIcon, XIcon } from './icons';

interface TradeJournalProps {
  onEditTrade: (trade: Trade) => void;
  onLogNewTrade: () => void;
}

const TradeCard: React.FC<{ trade: Trade, onEdit: () => void }> = ({ trade, onEdit }) => {
    const pnl = trade.pnl || 0;
    const isWin = trade.result === 'Win';
    const isLoss = trade.result === 'Loss';

    const pnlColor = isWin ? 'text-green-400' : isLoss ? 'text-red-400' : 'text-gray-400';
    const resultColor = isWin ? 'bg-green-600/20 text-green-300' : isLoss ? 'bg-red-600/20 text-red-300' : 'bg-yellow-600/20 text-yellow-300';

    return (
        <Card onClick={onEdit} className="grid grid-cols-12 gap-4 items-center cursor-pointer hover:bg-gray-700/50 transition-colors duration-200">
            <div className="col-span-2">
                <p className="font-semibold">{trade.pair}</p>
                <p className={`text-sm font-bold ${trade.direction === 'Buy' ? 'text-green-400' : 'text-red-400'}`}>{trade.direction}</p>
            </div>
            <div className="col-span-2">
                <p className="text-sm text-gray-400">{new Date(trade.date).toLocaleDateString()}</p>
                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${resultColor}`}>{trade.result}</span>
            </div>
            <div className="col-span-2 text-right">
                <p className={`font-semibold ${pnlColor}`}>{pnl >= 0 ? `+$${pnl.toFixed(2)}` : `-$${Math.abs(pnl).toFixed(2)}`}</p>
                <p className="text-sm text-gray-400">R:R {trade.rr}</p>
            </div>
             <div className="col-span-3 flex flex-wrap gap-1">
                {(trade.mindsetTags || []).slice(0, 3).map(tag => (
                    <span key={tag} className="text-xs bg-gray-600/50 px-2 py-1 rounded-full">{tag}</span>
                ))}
            </div>
            <div className="col-span-2">
                <p className="text-sm text-gray-400">Rating</p>
                <p className="font-semibold">{trade.rating}/10</p>
            </div>
             <div className="col-span-1 flex justify-end">
                {trade.beforeChartUrl && <img src={trade.beforeChartUrl} alt="before" className="w-10 h-6 rounded-sm object-cover" />}
            </div>
        </Card>
    );
};


export const TradeJournal: React.FC<TradeJournalProps> = ({ onEditTrade, onLogNewTrade }) => {
  const { trades } = useAppSelector((state) => state.data);
  const { journalFilter, journalDateFilter } = useAppSelector((state) => state.app);
  const dispatch = useAppDispatch();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredTrades = useMemo(() => {
    let tradesToFilter = trades;

    if (journalFilter) {
        tradesToFilter = trades.filter(t => journalFilter.violatingTradeIds.includes(t.id));
    } else if (journalDateFilter) {
        tradesToFilter = trades.filter(t => t.date.startsWith(journalDateFilter));
    }


    if (searchTerm) {
      tradesToFilter = tradesToFilter.filter(trade =>
        (trade.pair || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (trade.mindsetTags || []).some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    return tradesToFilter;
  }, [trades, searchTerm, journalFilter, journalDateFilter]);
  
  const clearRuleFilter = () => {
    dispatch(setJournalFilter(null));
  }

  const clearDateFilter = () => {
    dispatch(setJournalDateFilter(null));
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-white">Trade Journal</h1>
        <div className="flex items-center space-x-4">
          <div className="relative">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by pair or tag..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-gray-800 border border-gray-700 rounded-lg py-2 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button onClick={onLogNewTrade} className="flex items-center bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200">
            <PlusIcon className="w-5 h-5 mr-2" />
            Log New Trade
          </button>
        </div>
      </div>
      
      {journalFilter && (
        <div className="bg-blue-900/50 border border-blue-700/50 text-blue-300 p-3 rounded-lg flex justify-between items-center">
            <p className="text-sm">
                Showing trades violating the <strong>"{journalFilter.type}"</strong> rule from your self-analysis.
            </p>
            <button onClick={clearRuleFilter} className="flex items-center text-sm font-semibold hover:bg-blue-800/50 p-1 rounded-full">
                <XIcon className="w-4 h-4" />
            </button>
        </div>
      )}
      
      {journalDateFilter && (
        <div className="bg-blue-900/50 border border-blue-700/50 text-blue-300 p-3 rounded-lg flex justify-between items-center">
            <p className="text-sm">
                Showing trades for <strong>{new Date(journalDateFilter + 'T00:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</strong>.
            </p>
            <button onClick={clearDateFilter} className="flex items-center text-sm font-semibold hover:bg-blue-800/50 p-1 rounded-full">
                <XIcon className="w-4 h-4" />
            </button>
        </div>
      )}

      <div className="space-y-4">
        {filteredTrades.length > 0 ? (
          filteredTrades.map(trade => (
            <TradeCard key={trade.id} trade={trade} onEdit={() => onEditTrade(trade)} />
          ))
        ) : (
          <Card className="text-center py-16">
            <p className="text-gray-400">No trades found.</p>
            <p className="text-sm text-gray-500">{journalFilter || journalDateFilter ? "No trades match the current filter." : (searchTerm ? "Try adjusting your search term." : "Click 'Log New Trade' to get started.")}</p>
          </Card>
        )}
      </div>
    </div>
  );
};