
import React, { useState, useMemo } from 'react';
import { Card } from '../ui/Card';

const LabeledInput: React.FC<{ label: string; children: React.ReactNode; }> = ({ label, children }) => (
    <div>
        <label className="mb-1.5 text-sm font-medium text-gray-400 block">{label}</label>
        {children}
    </div>
);
const baseInputClasses = "bg-gray-700/50 border border-gray-600 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full";

const LevelRow: React.FC<{ label: string; value: string; color: string }> = ({ label, value, color }) => (
    <div className="flex justify-between text-sm p-2 rounded bg-gray-900/40">
        <span className={`font-semibold ${color}`}>{label}</span>
        <span className="font-mono font-medium">{value}</span>
    </div>
);

export const PivotPointCalculator: React.FC = () => {
    const [high, setHigh] = useState(1.0785);
    const [low, setLow] = useState(1.0710);
    const [close, setClose] = useState(1.0750);

    const pivots = useMemo(() => {
        const p = (high + low + close) / 3;
        const r1 = (2 * p) - low;
        const s1 = (2 * p) - high;
        const r2 = p + (high - low);
        const s2 = p - (high - low);
        const r3 = high + 2 * (p - low);
        const s3 = low - 2 * (high - p);

        return { p, r1, s1, r2, s2, r3, s3 };
    }, [high, low, close]);

    return (
        <Card className="max-w-md">
            <h2 className="text-lg font-semibold text-white mb-4">Classic Pivot Points</h2>
            <div className="space-y-4">
                <LabeledInput label="Previous Day High">
                    <input type="number" step="0.0001" value={high} onChange={e => setHigh(Number(e.target.value) || 0)} className={baseInputClasses} />
                </LabeledInput>
                <LabeledInput label="Previous Day Low">
                    <input type="number" step="0.0001" value={low} onChange={e => setLow(Number(e.target.value) || 0)} className={baseInputClasses} />
                </LabeledInput>
                <LabeledInput label="Previous Day Close">
                    <input type="number" step="0.0001" value={close} onChange={e => setClose(Number(e.target.value) || 0)} className={baseInputClasses} />
                </LabeledInput>
            </div>
             <div className="mt-6 border-t border-gray-700 pt-4">
                <h3 className="font-semibold mb-2">Calculated Levels</h3>
                <div className="space-y-1.5">
                    <LevelRow label="Resistance 3" value={pivots.r3.toFixed(4)} color="text-red-400" />
                    <LevelRow label="Resistance 2" value={pivots.r2.toFixed(4)} color="text-red-400" />
                    <LevelRow label="Resistance 1" value={pivots.r1.toFixed(4)} color="text-red-400" />
                    <LevelRow label="Pivot Point" value={pivots.p.toFixed(4)} color="text-yellow-400" />
                    <LevelRow label="Support 1" value={pivots.s1.toFixed(4)} color="text-green-400" />
                    <LevelRow label="Support 2" value={pivots.s2.toFixed(4)} color="text-green-400" />
                    <LevelRow label="Support 3" value={pivots.s3.toFixed(4)} color="text-green-400" />
                </div>
            </div>
        </Card>
    );
};
