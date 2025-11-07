import React, { useState } from 'react';
import type { Trade } from '../types';
import {
    CalculatorIcon, TrendingUpIcon, GitCompareArrowsIcon, PercentIcon, BaselineIcon,
    NetworkIcon, GitCommitVerticalIcon, WalletIcon, TrendingDownIcon, ShieldAlertIcon
} from './icons';

import { PositionSizeCalculator } from './toolkit/PositionSizeCalculator';
import { RRCalculator } from './toolkit/RRCalculator';
import { CompoundingProjector } from './toolkit/CompoundingProjector';
import { MarginCalculator } from './toolkit/MarginCalculator';
import { PipValueCalculator } from './toolkit/PipValueCalculator';
import { ProfitLossCalculator } from './toolkit/ProfitLossCalculator';
import { FibonacciCalculator } from './toolkit/FibonacciCalculator';
import { PivotPointCalculator } from './toolkit/PivotPointCalculator';
import { DrawdownCalculator } from './toolkit/DrawdownCalculator';
import { RiskOfRuinCalculator } from './toolkit/RiskOfRuinCalculator';

interface TraderToolkitProps {
    onLogPendingTrade: (pendingTrade: Partial<Trade>) => void;
}

const ToolTab: React.FC<{ active: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode; }> = ({ active, onClick, icon, children }) => (
    <button onClick={onClick} className={`flex items-center w-full px-3 py-2.5 text-sm font-medium rounded-lg transition-colors text-left ${active ? 'bg-blue-600/20 text-blue-300' : 'text-gray-400 hover:bg-gray-700/50'}`}>
        <span className="mr-3 text-gray-300">{icon}</span>
        {children}
    </button>
);

const tools = [
    { id: 'position-size', name: 'Position Size', icon: <CalculatorIcon className="w-5 h-5"/>, component: PositionSizeCalculator },
    { id: 'profit-loss', name: 'Profit & Loss', icon: <WalletIcon className="w-5 h-5"/>, component: ProfitLossCalculator },
    { id: 'pip-value', name: 'Pip Value', icon: <BaselineIcon className="w-5 h-5"/>, component: PipValueCalculator },
    { id: 'rr-level', name: 'R:R Level', icon: <GitCompareArrowsIcon className="w-5 h-5"/>, component: RRCalculator },
    { id: 'margin', name: 'Margin', icon: <PercentIcon className="w-5 h-5"/>, component: MarginCalculator },
    { id: 'fibonacci', name: 'Fibonacci Levels', icon: <NetworkIcon className="w-5 h-5"/>, component: FibonacciCalculator },
    { id: 'pivot-points', name: 'Pivot Points', icon: <GitCommitVerticalIcon className="w-5 h-5"/>, component: PivotPointCalculator },
    { id: 'compounding', name: 'Compounding Projector', icon: <TrendingUpIcon className="w-5 h-5"/>, component: CompoundingProjector },
    { id: 'drawdown', name: 'Drawdown Analysis', icon: <TrendingDownIcon className="w-5 h-5"/>, component: DrawdownCalculator },
    { id: 'risk-of-ruin', name: 'Risk of Ruin', icon: <ShieldAlertIcon className="w-5 h-5"/>, component: RiskOfRuinCalculator },
];


export const TraderToolkit: React.FC<TraderToolkitProps> = ({ onLogPendingTrade }) => {
  const [activeTool, setActiveTool] = useState(tools[0].id);

  const ActiveTool = tools.find(t => t.id === activeTool)?.component;

  return (
    <div className="space-y-6">
        <h1 className="text-2xl md:text-3xl font-bold text-white">Trader's Toolkit</h1>

        <div className="flex flex-col md:flex-row gap-8">
            <nav className="md:w-60 flex-shrink-0 space-y-1.5">
                {tools.map(tool => (
                    <ToolTab 
                        key={tool.id} 
                        active={activeTool === tool.id}
                        onClick={() => setActiveTool(tool.id)}
                        icon={tool.icon}
                    >
                        {tool.name}
                    </ToolTab>
                ))}
            </nav>
            <div className="flex-1 min-w-0">
                {ActiveTool && <ActiveTool onLogPendingTrade={onLogPendingTrade} />}
            </div>
        </div>
    </div>
  );
};
