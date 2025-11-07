import React, { useState, useMemo } from 'react';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { setView, setJournalDateFilter } from '../store/appSlice';
import { Card } from './ui/Card';

type DailyPnl = {
    pnl: number;
    count: number;
};

const CalendarDay: React.FC<{
    day: Date | null;
    isToday: boolean;
    isInCurrentMonth: boolean;
    data?: DailyPnl;
    onClick: (date: Date) => void;
}> = ({ day, isToday, isInCurrentMonth, data, onClick }) => {
    if (!day) {
        return <div className="border border-gray-800/50"></div>;
    }

    const hasTrades = data && data.count > 0;
    const isWin = hasTrades && data.pnl > 0;
    const isLoss = hasTrades && data.pnl < 0;

    const pnlAbs = Math.abs(data?.pnl || 0);
    const opacity = Math.min(0.2 + (pnlAbs / 500), 1);

    const bgClass = hasTrades 
        ? isWin ? `bg-green-500` : `bg-red-500`
        : `bg-gray-700/30`;
    
    const bgStyle = hasTrades ? { backgroundColor: isWin ? `rgba(16, 185, 129, ${opacity})` : `rgba(239, 68, 68, ${opacity})` } : {};

    return (
        <div
            onClick={() => hasTrades && onClick(day)}
            className={`relative p-2 border border-gray-800/50 transition-colors duration-200 group ${hasTrades ? 'cursor-pointer hover:border-blue-500' : ''} ${!isInCurrentMonth ? 'bg-gray-800/40' : ''}`}
            style={bgStyle}
        >
            <div className={`absolute top-1.5 right-1.5 text-xs ${isToday ? 'bg-blue-600 text-white rounded-full h-5 w-5 flex items-center justify-center' : 'text-gray-400'}`}>
                {day.getDate()}
            </div>
            {hasTrades && (
                <div className="absolute bottom-1 left-1 right-1 text-center">
                    <p className={`text-xs font-bold truncate ${isWin ? 'text-green-200' : 'text-red-200'}`}>
                        {data.pnl.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
                    </p>
                </div>
            )}
        </div>
    );
};

export const CalendarView: React.FC = () => {
    const dispatch = useAppDispatch();
    const { trades } = useAppSelector(state => state.data);
    const [currentDate, setCurrentDate] = useState(new Date());

    const { dailyPnlMap, weeklySummary, calendarGrid } = useMemo(() => {
        const pnlMap = new Map<string, DailyPnl>();
        trades.forEach(trade => {
            const dateKey = trade.date.split('T')[0];
            const current = pnlMap.get(dateKey) || { pnl: 0, count: 0 };
            current.pnl += trade.pnl || 0;
            current.count += 1;
            pnlMap.set(dateKey, current);
        });
        
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const firstDayOfMonth = new Date(year, month, 1);
        const lastDayOfMonth = new Date(year, month + 1, 0);

        const grid: (Date | null)[] = [];
        const startDayOfWeek = firstDayOfMonth.getDay(); 
        for (let i = 0; i < startDayOfWeek; i++) {
            const prevMonthDay = new Date(year, month, i - startDayOfWeek + 1);
            grid.push(prevMonthDay);
        }

        for (let i = 1; i <= lastDayOfMonth.getDate(); i++) {
            grid.push(new Date(year, month, i));
        }

        const endDayOfWeek = lastDayOfMonth.getDay();
        for (let i = 1; i < 7 - endDayOfWeek; i++) {
            const nextMonthDay = new Date(year, month + 1, i);
            grid.push(nextMonthDay);
        }

        const summary: { week: number, pnl: number }[] = [];
        let currentWeek = -1;
        let weekPnl = 0;
        grid.forEach((day, index) => {
             if (index % 7 === 0) {
                if (currentWeek !== -1) summary.push({ week: currentWeek, pnl: weekPnl });
                weekPnl = 0;
                currentWeek++;
             }
             if (day) {
                 const dateKey = day.toISOString().split('T')[0];
                 weekPnl += pnlMap.get(dateKey)?.pnl || 0;
             }
        });
        summary.push({ week: currentWeek, pnl: weekPnl });


        return { dailyPnlMap: pnlMap, weeklySummary: summary, calendarGrid: grid };
    }, [trades, currentDate]);

    const handleDateClick = (date: Date) => {
        const dateKey = date.toISOString().split('T')[0];
        dispatch(setJournalDateFilter(dateKey));
        dispatch(setView('journal'));
    };

    const today = new Date();

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-white">Calendar</h1>
            <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-1">
                    <Card>
                        <div className="flex justify-between items-center mb-4 px-2">
                             <div className="flex items-center space-x-2">
                                <select value={currentDate.getMonth()} onChange={e => setCurrentDate(new Date(currentDate.getFullYear(), parseInt(e.target.value), 1))} className="bg-gray-700/50 border border-gray-600 rounded-md px-3 py-1.5 font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500">
                                    {Array.from({length: 12}, (_, i) => new Date(0, i)).map((d,i) => <option key={i} value={i}>{d.toLocaleString('default', { month: 'long' })}</option>)}
                                </select>
                                <select value={currentDate.getFullYear()} onChange={e => setCurrentDate(new Date(parseInt(e.target.value), currentDate.getMonth(), 1))} className="bg-gray-700/50 border border-gray-600 rounded-md px-3 py-1.5 font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500">
                                    {[...Array(5)].map((_, i) => <option key={i}>{today.getFullYear() - i}</option>)}
                                </select>
                             </div>
                             <div className="flex items-center space-x-1">
                                <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))} className="p-2 bg-gray-700/50 rounded-md hover:bg-gray-600">&lt;</button>
                                <button onClick={() => setCurrentDate(new Date())} className="px-3 py-1.5 bg-gray-700/50 rounded-md hover:bg-gray-600 text-sm">Today</button>
                                <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))} className="p-2 bg-gray-700/50 rounded-md hover:bg-gray-600">&gt;</button>
                             </div>
                        </div>
                        <div className="grid grid-cols-7">
                            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                                <div key={day} className="text-center font-semibold text-gray-400 text-sm py-2">{day}</div>
                            ))}
                        </div>
                        <div className="grid grid-cols-7 grid-rows-6 h-[calc(80vh-180px)] min-h-[400px]">
                            {calendarGrid.map((day, index) => (
                                <CalendarDay 
                                    key={day ? day.toISOString() : `empty-${index}`}
                                    day={day}
                                    isToday={day?.toDateString() === today.toDateString()}
                                    isInCurrentMonth={day?.getMonth() === currentDate.getMonth()}
                                    data={day ? dailyPnlMap.get(day.toISOString().split('T')[0]) : undefined}
                                    onClick={handleDateClick}
                                />
                            ))}
                        </div>
                    </Card>
                </div>
                <div className="w-full md:w-60">
                    <Card>
                        <h2 className="text-lg font-semibold text-white mb-3">Weekly Summary</h2>
                        <div className="space-y-2">
                            {weeklySummary.map(({ week, pnl }) => (
                                <div key={week} className="flex justify-between items-center bg-gray-700/30 p-2.5 rounded-lg">
                                    <span className="text-sm font-medium text-gray-300">Week {week + 1}</span>
                                    <span className={`text-sm font-bold ${pnl > 0 ? 'text-green-400' : pnl < 0 ? 'text-red-400' : 'text-gray-400'}`}>
                                        {pnl.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
};
