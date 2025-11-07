export type Direction = 'Buy' | 'Sell';
export type Result = 'Win' | 'Loss' | 'Break-Even';
export type Session = 'London' | 'New York' | 'Tokyo' | 'Sydney';

export type View = 'dashboard' | 'journal' | 'analysis' | 'toolkit' | 'settings' | 'calendar';

export interface User {
  id: string; // Supabase auth user id
  email: string;
  fullName: string;
}

export interface TradingAccount {
  id: string; // uuid
  userId: string;
  name: string;
  startingBalance: number;
  currency: 'USD' | 'EUR' | 'GBP';
  isDefault: boolean;
}

export interface Trade {
  id: string;
  userId: string;
  tradingAccountId: string;
  date: string; // ISO string
  pair: string;
  direction: Direction;
  result: Result;
  rr: string; // e.g., "1:3.5"
  pnl: number;
  mindsetTags: string[];
  strategyChecklist: string[];
  beforeChartUrl?: string;
  afterChartUrl?: string;
  feedback: Array<{ question: string; answer: string; }>;
  rating: number; // 1-10
  isSample?: boolean;
}

export interface SWOT {
  userId: string;
  tradingAccountId: string;
  strengths: string;
  weaknesses: string;
  opportunities: string;
  threats: string;
}

export const TRADER_STAGES = [
  "Stage 1: Unconscious Incompetence",
  "Stage 2: Conscious Incompetence",
  "Stage 3: Conscious Competence",
  "Stage 4: Unconscious Competence",
] as const;

export type TraderStage = typeof TRADER_STAGES[number];

export interface Evolution {
  userId: string;
  tradingAccountId: string;
  currentStage: TraderStage;
  journal: string;
}

// NEW TYPES FOR PERSONALIZED SETTINGS

export interface RiskReductionRule {
  active: boolean;
  consecutiveLosses: number;
  reducedRisk: number;
}

export interface TradingPlan {
  standardRisk: number; // percentage
  maxDailyLoss: number; // percentage
  maxConsecutiveLosses: number;
  weeklyProfitTarget: number; // percentage
  riskReductionRule: RiskReductionRule;
  timezone: string;
  coreSessions: Session[];
  nudgeOnSessionMismatch: boolean;
  corePairs: string[];
  nudgeOnPairMismatch: boolean;
}

export interface JournalSettings {
  confirmationTags: string[];
  mindsetTags: string[];
  customQuestions: string[];
}

export interface UserSettings {
  userId: string;
  tradingPlan: TradingPlan;
  journalSettings: JournalSettings;
}

// NEW TYPES FOR EVOLUTION ENGINE
export type JournalFilterType = 'risk' | 'session' | 'pair' | 'setup';
export interface JournalFilter {
  type: JournalFilterType;
  violatingTradeIds: string[];
}