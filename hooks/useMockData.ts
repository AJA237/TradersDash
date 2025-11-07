
import { Trade, SWOT, Evolution } from '../types';

const generateRandomTrades = (): Trade[] => {
  const trades: Trade[] = [];
  const pairs = ['EUR/USD', 'GBP/USD', 'USD/JPY', 'AUD/USD', 'USD/CAD'];
  const directions: ('Buy' | 'Sell')[] = ['Buy', 'Sell'];
  const results: ('Win' | 'Loss' | 'Break-Even')[] = ['Win', 'Loss', 'Break-Even'];
  const tags = ['#FOMO', '#Patient', '#Over-Confident', '#Focused', '#Tired'];

  for (let i = 0; i < 42; i++) {
    const result = results[Math.floor(Math.random() * results.length)];
    const pnl = result === 'Win' ? Math.random() * 200 + 50 : result === 'Loss' ? -(Math.random() * 100 + 20) : 0;
    trades.push({
      id: `trade-${i}`,
      userId: 'mock-user-id',
      tradingAccountId: 'mock-account-id',
      date: new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString(),
      pair: pairs[Math.floor(Math.random() * pairs.length)],
      direction: directions[Math.floor(Math.random() * directions.length)],
      result: result,
      rr: `1:${(Math.random() * 4 + 1).toFixed(1)}`,
      pnl: parseFloat(pnl.toFixed(2)),
      mindsetTags: [tags[Math.floor(Math.random() * tags.length)]],
      strategyChecklist: ["50 EMA Crossover"],
      feedback: [
          { question: "What were my feelings during the trade?", answer: "Anxious during the trade, relieved after." },
          { question: "What did I like about this trade?", answer: "Good entry point based on my strategy." },
          { question: "What did I dislike about this trade?", answer: "I didn't stick to my stop-loss rule strictly." },
          { question: "What are my key insights from this trade?", answer: "Need to work on in-trade discipline and trusting my plan." }
      ],
      rating: Math.floor(Math.random() * 5) + 5,
      beforeChartUrl: `https://picsum.photos/seed/before${i}/400/250`,
      afterChartUrl: `https://picsum.photos/seed/after${i}/400/250`,
    });
  }
  return trades.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};


export const useMockData = () => {
  const trades: Trade[] = generateRandomTrades();

  const swot: SWOT = {
    userId: 'mock-user-id',
    tradingAccountId: 'mock-account-id',
    strengths: "Patience in waiting for A+ setups.\nGood at pre-market analysis.",
    weaknesses: "Tendency for FOMO after a losing streak.\nSometimes move stop-loss too early.",
    opportunities: "Explore trading the Asian session for more opportunities.\nDevelop a more robust risk management model.",
    threats: "High-impact news events disrupting technical setups.\nGeopolitical instability causing market volatility.",
  };

  const evolution: Evolution = {
    userId: 'mock-user-id',
    tradingAccountId: 'mock-account-id',
    currentStage: "Stage 2: Conscious Incompetence",
    journal: "1. Review every losing trade without emotional attachment.\n2. Strictly adhere to my pre-defined checklist for every entry.\n3. Meditate for 5 minutes before each trading session to clear my mind.",
  };

  return { trades, swot, evolution };
};
