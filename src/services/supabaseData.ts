import { supabase } from './supabaseClient';
import type { Evolution, SWOT, Trade, TradingAccount, User, UserSettings } from '../../types';

const randomId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2));

// Helper to check if error is due to missing table
const isMissingTableError = (error: any): boolean => {
  if (!error) return false;
  const message = error.message?.toLowerCase() || '';
  const code = error.code || '';
  return (
    code === '42P01' ||
    message.includes('schema cache') ||
    message.includes('does not exist') ||
    message.includes('relation') && message.includes('does not exist')
  );
};

// Helper to log missing table error with SQL
const logMissingTableError = (tableName: string, sql?: string) => {
  console.error(`[Supabase] Table "${tableName}" does not exist. Please run the migration SQL in your Supabase dashboard.`);
  if (sql) {
    console.error(`[Supabase] SQL to create table:`, sql);
  }
};

const DEFAULT_TRADING_PLAN = {
  standardRisk: 1.0,
  maxDailyLoss: 3.0,
  maxConsecutiveLosses: 3,
  weeklyProfitTarget: 5.0,
  riskReductionRule: { active: false, consecutiveLosses: 2, reducedRisk: 0.5 },
  timezone: 'GMT',
  coreSessions: ['London', 'New York'],
  nudgeOnSessionMismatch: true,
  corePairs: ['EUR/USD', 'GBP/USD', 'USD/JPY', 'AUD/USD', 'USD/CAD'],
  nudgeOnPairMismatch: true,
} as const;

const DEFAULT_JOURNAL_SETTINGS = {
  confirmationTags: ['BOS', 'Imbalance', 'FU Candle', 'IC Candle', '50 EMA Crossover'],
  mindsetTags: ['#FOMO', '#Patient', '#Over-Confident', '#Focused', '#Tired', '#Disciplined', '#Anxious'],
  customQuestions: [
    'What were my feelings during the trade?',
    'What did I like about this trade?',
    'What did I dislike about this trade?',
    'What are my key insights from this trade?',
  ],
} as const;

type TradingAccountRow = {
  id: string;
  user_id: string;
  name: string;
  starting_balance: number;
  currency: string;
  is_default: boolean;
};

type TradeRow = {
  id: string;
  user_id: string;
  account_id: string;
  date: string;
  pair: string;
  direction: string;
  result: string;
  rr: string | number | null;
  pnl: number | null;
  mindset_tags: string[] | null;
  strategy_checklist: string[] | null;
  feedback: Array<{ question: string; answer: string }> | null;
  rating: number | null;
  before_chart_url: string | null;
  after_chart_url: string | null;
  is_sample: boolean | null;
};

type SwotRow = {
  user_id: string;
  account_id: string;
  strengths: string;
  weaknesses: string;
  opportunities: string;
  threats: string;
};

type EvolutionRow = {
  user_id: string;
  account_id: string;
  current_stage: string;
  journal: string;
};

type UserSettingsRow = {
  user_id: string;
  trading_plan: any;
  journal_settings: any;
};

const mapAccountRow = (row: TradingAccountRow): TradingAccount => ({
  id: row.id,
  userId: row.user_id,
  name: row.name,
  startingBalance: Number(row.starting_balance ?? 0),
  currency: (['USD', 'EUR', 'GBP'].includes(row.currency) ? row.currency : 'USD') as TradingAccount['currency'],
  isDefault: !!row.is_default,
});

const mapTradeRow = (row: TradeRow): Trade => ({
  id: row.id,
  userId: row.user_id,
  tradingAccountId: row.account_id,
  date: row.date,
  pair: row.pair,
  direction: row.direction as Trade['direction'],
  result: row.result as Trade['result'],
  rr: typeof row.rr === 'number' ? `1:${row.rr.toFixed(2)}` : (row.rr ?? '1:0'),
  pnl: Number(row.pnl ?? 0),
  mindsetTags: row.mindset_tags ?? [],
  strategyChecklist: row.strategy_checklist ?? [],
  feedback: row.feedback ?? [],
  rating: row.rating ?? 0,
  beforeChartUrl: row.before_chart_url ?? undefined,
  afterChartUrl: row.after_chart_url ?? undefined,
  isSample: !!row.is_sample,
});

const mapSwotRow = (row: SwotRow): SWOT => ({
  userId: row.user_id,
  tradingAccountId: row.account_id,
  strengths: row.strengths,
  weaknesses: row.weaknesses,
  opportunities: row.opportunities,
  threats: row.threats,
});

const mapEvolutionRow = (row: EvolutionRow): Evolution => ({
  userId: row.user_id,
  tradingAccountId: row.account_id,
  currentStage: row.current_stage as Evolution['currentStage'],
  journal: row.journal,
});

const mapSettingsRow = (row: UserSettingsRow): UserSettings => ({
  userId: row.user_id,
  tradingPlan: row.trading_plan ?? DEFAULT_TRADING_PLAN,
  journalSettings: row.journal_settings ?? DEFAULT_JOURNAL_SETTINGS,
});

const createInitialSwot = (userId: string, accountId: string): SWOT => ({
  userId,
  tradingAccountId: accountId,
  strengths: 'Patience in waiting for A+ setups.\nGood at pre-market analysis.',
  weaknesses: 'Tendency for FOMO after a losing streak.\nSometimes move stop-loss too early.',
  opportunities: 'Explore trading the Asian session for more opportunities.\nDevelop a more robust risk management model.',
  threats: 'High-impact news events disrupting technical setups.\nGeopolitical instability causing market volatility.',
});

const createInitialEvolution = (userId: string, accountId: string): Evolution => ({
  userId,
  tradingAccountId: accountId,
  currentStage: 'Stage 2: Conscious Incompetence',
  journal: '1. Review every losing trade without emotional attachment.\n2. Strictly adhere to my pre-defined checklist for every entry.\n3. Meditate for 5 minutes before each trading session to clear my mind.',
});

const generateSampleTrades = (userId: string, accountId: string): TradeRow[] => {
  const trades: TradeRow[] = [];
  const pairs = DEFAULT_TRADING_PLAN.corePairs;
  const directions: Array<Trade['direction']> = ['Buy', 'Sell'];
  const results: Array<Trade['result']> = ['Win', 'Loss', 'Break-Even'];
  const mindsetTags = DEFAULT_JOURNAL_SETTINGS.mindsetTags;
  const strategyTags = DEFAULT_JOURNAL_SETTINGS.confirmationTags;

  for (let i = 0; i < 40; i++) {
    const result = results[Math.floor(Math.random() * results.length)];
    const rrValue = Number((Math.random() * 4 + 1).toFixed(1));
    const riskAmount = 100;
    let pnl = 0;
    if (result === 'Win') pnl = riskAmount * rrValue;
    if (result === 'Loss') pnl = -riskAmount;

    trades.push({
      id: randomId(),
      user_id: userId,
      account_id: accountId,
      date: new Date(Date.now() - i * (12 * 60 * 60 * 1000)).toISOString(),
      pair: pairs[Math.floor(Math.random() * pairs.length)],
      direction: directions[Math.floor(Math.random() * directions.length)],
      result,
      rr: `1:${rrValue}`,
      pnl,
      mindset_tags: [mindsetTags[Math.floor(Math.random() * mindsetTags.length)]],
      strategy_checklist: [strategyTags[Math.floor(Math.random() * strategyTags.length)]],
      feedback: DEFAULT_JOURNAL_SETTINGS.customQuestions.map((q) => ({ question: q, answer: 'Sample insight for review.' })),
      rating: Math.floor(Math.random() * 4) + 7,
      before_chart_url: `https://picsum.photos/seed/before-${accountId}-${i}/400/250`,
      after_chart_url: `https://picsum.photos/seed/after-${accountId}-${i}/400/250`,
      is_sample: true,
    });
  }
  return trades;
};

const ensureDefaultAccount = async (userId: string) => {
  const accounts = await fetchTradingAccounts(userId);
  if (accounts.length === 0) return;
  if (!accounts.some((acc) => acc.isDefault)) {
    const first = accounts[0];
    const { error } = await supabase.from('trading_accounts').update({ is_default: true }).eq('id', first.id);
    if (error && !isMissingTableError(error)) {
      console.warn('[Supabase] Could not set default account:', error.message);
    }
  }
};

const ensureSwotExists = async (userId: string, accountId: string): Promise<SWOT> => {
  const { data, error } = await supabase
    .from('swot')
    .select('user_id, account_id, strengths, weaknesses, opportunities, threats')
    .eq('user_id', userId)
    .eq('account_id', accountId)
    .maybeSingle();

  if (error) {
    if (isMissingTableError(error)) {
      logMissingTableError('swot');
      console.warn('[Supabase] Returning default SWOT (table missing)');
      return createInitialSwot(userId, accountId);
    }
    if (error.code !== 'PGRST116') {
      console.error('[Supabase] Error fetching SWOT:', error);
      throw new Error(error.message);
    }
  }
  if (data) return mapSwotRow(data as SwotRow);

  const swot = createInitialSwot(userId, accountId);
  try {
    await saveSwot(swot);
  } catch (err: any) {
    if (err.message?.includes('missing') || err.message?.includes('schema cache')) {
      console.warn('[Supabase] Could not save SWOT (table missing). Returning defaults.');
    } else {
      throw err;
    }
  }
  return swot;
};

const ensureEvolutionExists = async (userId: string, accountId: string): Promise<Evolution> => {
  const { data, error } = await supabase
    .from('evolutions')
    .select('user_id, account_id, current_stage, journal')
    .eq('user_id', userId)
    .eq('account_id', accountId)
    .maybeSingle();

  if (error) {
    if (isMissingTableError(error)) {
      logMissingTableError('evolutions');
      console.warn('[Supabase] Returning default evolution (table missing)');
      return createInitialEvolution(userId, accountId);
    }
    if (error.code !== 'PGRST116') {
      console.error('[Supabase] Error fetching evolution:', error);
      throw new Error(error.message);
    }
  }
  if (data) return mapEvolutionRow(data as EvolutionRow);

  const evolution = createInitialEvolution(userId, accountId);
  try {
    await saveEvolution(evolution);
  } catch (err: any) {
    if (err.message?.includes('missing') || err.message?.includes('schema cache')) {
      console.warn('[Supabase] Could not save evolution (table missing). Returning defaults.');
    } else {
      throw err;
    }
  }
  return evolution;
};

const upsertUserSettings = async (settings: UserSettings): Promise<UserSettings> => {
  console.log('[Supabase] Upserting user settings for user:', settings.userId);
  const { data, error } = await supabase
    .from('user_settings')
    .upsert(
      {
        user_id: settings.userId,
        trading_plan: settings.tradingPlan,
        journal_settings: settings.journalSettings,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
    .select('user_id, trading_plan, journal_settings')
    .single();

  if (error) {
    if (isMissingTableError(error)) {
      logMissingTableError('user_settings');
      console.warn('[Supabase] Returning in-memory settings (not persisted, table missing)');
      return settings;
    }
    console.error('[Supabase] Error upserting user settings:', error);
    throw new Error(`Failed to save user settings: ${error.message}`);
  }
  return mapSettingsRow(data as UserSettingsRow);
};

export const fetchTradingAccounts = async (userId: string): Promise<TradingAccount[]> => {
  console.log('[Supabase] Fetching trading accounts for user:', userId);
  const { data, error } = await supabase
    .from('trading_accounts')
    .select('id, user_id, name, starting_balance, currency, is_default')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) {
    if (isMissingTableError(error)) {
      logMissingTableError('trading_accounts', `
CREATE TABLE IF NOT EXISTS trading_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  starting_balance NUMERIC DEFAULT 0,
  currency TEXT DEFAULT 'USD',
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE trading_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own accounts"
  ON trading_accounts
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
      `);
      console.warn('[Supabase] Returning empty array for trading accounts (table missing)');
      return [];
    }
    console.error('[Supabase] Error fetching trading accounts:', error);
    throw new Error(`Failed to fetch trading accounts: ${error.message}`);
  }
  console.log('[Supabase] Found', data?.length ?? 0, 'trading accounts');
  return (data ?? []).map((row) => mapAccountRow(row as TradingAccountRow));
};

export const fetchUserSettings = async (userId: string): Promise<UserSettings> => {
  console.log('[Supabase] Fetching user settings for user:', userId);
  const { data, error } = await supabase
    .from('user_settings')
    .select('user_id, trading_plan, journal_settings')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    if (isMissingTableError(error)) {
      logMissingTableError('user_settings', `
CREATE TABLE IF NOT EXISTS user_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  trading_plan JSONB DEFAULT '{}'::jsonb,
  journal_settings JSONB DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own settings"
  ON user_settings
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
      `);
      console.warn('[Supabase] Returning default settings (table missing)');
      return { userId, tradingPlan: DEFAULT_TRADING_PLAN, journalSettings: DEFAULT_JOURNAL_SETTINGS };
    }
    if (error.code !== 'PGRST116') {
      console.error('[Supabase] Error fetching user settings:', error);
      throw new Error(`Failed to fetch user settings: ${error.message}`);
    }
  }
  if (data) return mapSettingsRow(data as UserSettingsRow);
  console.log('[Supabase] Creating default user settings for user:', userId);
  try {
    return await upsertUserSettings({ userId, tradingPlan: DEFAULT_TRADING_PLAN, journalSettings: DEFAULT_JOURNAL_SETTINGS });
  } catch (err: any) {
    if (err.message?.includes('missing') || err.message?.includes('schema cache')) {
      console.warn('[Supabase] Could not create user settings (table missing). Returning defaults.');
      return { userId, tradingPlan: DEFAULT_TRADING_PLAN, journalSettings: DEFAULT_JOURNAL_SETTINGS };
    }
    throw err;
  }
};

export const saveUserSettings = async (settings: UserSettings): Promise<UserSettings> => upsertUserSettings(settings);

export const fetchAccountData = async (userId: string, accountId: string, includeSample = false) => {
  console.log('[Supabase] Fetching account data for user:', userId, 'account:', accountId, 'includeSample:', includeSample);
  const [tradesRes, swot, evolution] = await Promise.all([
    supabase
      .from('trades')
      .select(
        'id, user_id, account_id, date, pair, direction, result, rr, pnl, mindset_tags, strategy_checklist, feedback, rating, before_chart_url, after_chart_url, is_sample'
      )
      .eq('user_id', userId)
      .eq('account_id', accountId)
      .order('date', { ascending: false }),
    ensureSwotExists(userId, accountId),
    ensureEvolutionExists(userId, accountId),
  ]);

  if (tradesRes.error) {
    if (isMissingTableError(tradesRes.error)) {
      logMissingTableError('trades');
      console.warn('[Supabase] Returning empty trades array (table missing)');
      return {
        trades: [],
        swot,
        evolution,
        activeAccountId: accountId,
      };
    }
    console.error('[Supabase] Error fetching trades:', tradesRes.error);
    throw new Error(tradesRes.error.message);
  }
  const trades = (tradesRes.data ?? [])
    .map((row) => mapTradeRow(row as TradeRow))
    .filter((trade) => includeSample || !trade.isSample);

  console.log('[Supabase] Found', trades.length, 'trades (filtered from', tradesRes.data?.length ?? 0, 'total)');
  return {
    trades,
    swot,
    evolution,
    activeAccountId: accountId,
  };
};

export const saveTrade = async (trade: Trade) => {
  const row: TradeRow = {
    id: trade.id ?? randomId(),
    user_id: trade.userId,
    account_id: trade.tradingAccountId,
    date: trade.date,
    pair: trade.pair,
    direction: trade.direction,
    result: trade.result,
    rr: trade.rr,
    pnl: trade.pnl,
    mindset_tags: trade.mindsetTags ?? [],
    strategy_checklist: trade.strategyChecklist ?? [],
    feedback: trade.feedback ?? [],
    rating: trade.rating ?? null,
    before_chart_url: trade.beforeChartUrl ?? null,
    after_chart_url: trade.afterChartUrl ?? null,
    is_sample: trade.isSample ?? false,
  };

  const { error } = await supabase.from('trades').upsert(row, { onConflict: 'id' });
  if (error) {
    if (isMissingTableError(error)) {
      logMissingTableError('trades');
      console.warn('[Supabase] Trade not saved (table missing). Returning trade ID anyway.');
      return row.id;
    }
    throw new Error(error.message);
  }
  return row.id;
};

export const deleteTrade = async (userId: string, tradeId: string) => {
  const { error } = await supabase.from('trades').delete().eq('id', tradeId).eq('user_id', userId);
  if (error) {
    if (isMissingTableError(error)) {
      logMissingTableError('trades');
      console.warn('[Supabase] Trade not deleted (table missing). Operation skipped.');
      return;
    }
    throw new Error(error.message);
  }
};

export const saveSwot = async (swot: SWOT): Promise<SWOT> => {
  const { error } = await supabase
    .from('swot')
    .upsert(
      {
        user_id: swot.userId,
        account_id: swot.tradingAccountId,
        strengths: swot.strengths,
        weaknesses: swot.weaknesses,
        opportunities: swot.opportunities,
        threats: swot.threats,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,account_id' }
    );

  if (error) {
    if (isMissingTableError(error)) {
      logMissingTableError('swot');
      console.warn('[Supabase] SWOT not saved (table missing). Returning in-memory SWOT.');
      return swot;
    }
    throw new Error(error.message);
  }
  return swot;
};

export const saveEvolution = async (evolution: Evolution): Promise<Evolution> => {
  const { error } = await supabase
    .from('evolutions')
    .upsert(
      {
        user_id: evolution.userId,
        account_id: evolution.tradingAccountId,
        current_stage: evolution.currentStage,
        journal: evolution.journal,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,account_id' }
    );

  if (error) {
    if (isMissingTableError(error)) {
      logMissingTableError('evolutions');
      console.warn('[Supabase] Evolution not saved (table missing). Returning in-memory evolution.');
      return evolution;
    }
    throw new Error(error.message);
  }
  return evolution;
};

const seedSampleTradesForAccount = async (userId: string, accountId: string) => {
  const sampleTrades = generateSampleTrades(userId, accountId);
  if (sampleTrades.length === 0) return;
  const { error } = await supabase.from('trades').insert(sampleTrades);
  if (error) {
    if (isMissingTableError(error)) {
      logMissingTableError('trades');
      console.warn('[Supabase] Sample trades not seeded (table missing).');
      return;
    }
    throw new Error(error.message);
  }
};

export const createTradingAccount = async (
  userId: string,
  data: Omit<TradingAccount, 'id' | 'userId' | 'isDefault'>,
  options: { makeDefault?: boolean; seedSampleData?: boolean } = {}
): Promise<TradingAccount> => {
  const existingAccounts = await fetchTradingAccounts(userId);
  const makeDefault = options.makeDefault ?? existingAccounts.length === 0;

  if (makeDefault) {
    const { error: updateError } = await supabase.from('trading_accounts').update({ is_default: false }).eq('user_id', userId);
    if (updateError && !isMissingTableError(updateError)) {
      console.warn('[Supabase] Could not update default accounts:', updateError.message);
    }
  }

  const accountRow = {
    id: randomId(),
    user_id: userId,
    name: data.name,
    starting_balance: data.startingBalance,
    currency: data.currency,
    is_default: makeDefault,
    created_at: new Date().toISOString(),
  };

  const { data: inserted, error } = await supabase
    .from('trading_accounts')
    .insert(accountRow)
    .select('id, user_id, name, starting_balance, currency, is_default')
    .single();

  if (error) {
    if (isMissingTableError(error)) {
      logMissingTableError('trading_accounts');
      console.warn('[Supabase] Account not created (table missing). Returning in-memory account.');
      // Return a mock account object
      return {
        id: accountRow.id,
        userId,
        name: data.name,
        startingBalance: data.startingBalance,
        currency: data.currency,
        isDefault: makeDefault,
      };
    }
    throw new Error(error.message);
  }
  const account = mapAccountRow(inserted as TradingAccountRow);

  await Promise.all([ensureSwotExists(userId, account.id), ensureEvolutionExists(userId, account.id)]);

  if (options.seedSampleData ?? existingAccounts.length === 0) {
    await seedSampleTradesForAccount(userId, account.id);
  }

  return account;
};

export const updateTradingAccount = async (userId: string, account: TradingAccount): Promise<TradingAccount[]> => {
  const { error } = await supabase
    .from('trading_accounts')
    .update({
      name: account.name,
      starting_balance: account.startingBalance,
      currency: account.currency,
      is_default: account.isDefault,
      updated_at: new Date().toISOString(),
    })
    .eq('id', account.id)
    .eq('user_id', userId);

  if (error) {
    if (isMissingTableError(error)) {
      logMissingTableError('trading_accounts');
      console.warn('[Supabase] Account not updated (table missing). Returning current accounts.');
      return await fetchTradingAccounts(userId);
    }
    throw new Error(error.message);
  }

  if (account.isDefault) {
    const { error: updateError1 } = await supabase.from('trading_accounts').update({ is_default: false }).eq('user_id', userId).neq('id', account.id);
    if (updateError1 && !isMissingTableError(updateError1)) {
      console.warn('[Supabase] Could not update default accounts:', updateError1.message);
    }
    const { error: updateError2 } = await supabase.from('trading_accounts').update({ is_default: true }).eq('id', account.id);
    if (updateError2 && !isMissingTableError(updateError2)) {
      console.warn('[Supabase] Could not set account as default:', updateError2.message);
    }
  }

  return await fetchTradingAccounts(userId);
};

export const deleteTradingAccount = async (userId: string, accountId: string): Promise<TradingAccount[]> => {
  const { error: tradesError } = await supabase.from('trades').delete().eq('user_id', userId).eq('account_id', accountId);
  if (tradesError && !isMissingTableError(tradesError)) {
    console.warn('[Supabase] Could not delete trades:', tradesError.message);
  }
  const { error: swotError } = await supabase.from('swot').delete().eq('user_id', userId).eq('account_id', accountId);
  if (swotError && !isMissingTableError(swotError)) {
    console.warn('[Supabase] Could not delete SWOT:', swotError.message);
  }
  const { error: evolutionsError } = await supabase.from('evolutions').delete().eq('user_id', userId).eq('account_id', accountId);
  if (evolutionsError && !isMissingTableError(evolutionsError)) {
    console.warn('[Supabase] Could not delete evolutions:', evolutionsError.message);
  }

  const { error } = await supabase.from('trading_accounts').delete().eq('id', accountId).eq('user_id', userId);
  if (error) {
    if (isMissingTableError(error)) {
      logMissingTableError('trading_accounts');
      console.warn('[Supabase] Account not deleted (table missing). Returning current accounts.');
      return await fetchTradingAccounts(userId);
    }
    throw new Error(error.message);
  }

  await ensureDefaultAccount(userId);
  return await fetchTradingAccounts(userId);
};

export const removeSampleData = async (userId: string) => {
  const { error } = await supabase.from('trades').delete().eq('user_id', userId).eq('is_sample', true);
  if (error) {
    if (isMissingTableError(error)) {
      logMissingTableError('trades');
      console.warn('[Supabase] Sample data not removed (table missing).');
      return;
    }
    throw new Error(error.message);
  }
};

export const bootstrapUser = async (user: User) => {
  console.log('[Supabase] Bootstrapping user:', user.id, user.email);
  try {
    await fetchUserSettings(user.id);
    console.log('[Supabase] User settings loaded');
  } catch (err) {
    console.warn('[Supabase] Could not load user settings (may be missing table):', err);
  }

  try {
    const accounts = await fetchTradingAccounts(user.id);
    console.log('[Supabase] Found', accounts.length, 'trading accounts');

    if (accounts.length === 0) {
      console.log('[Supabase] No accounts found, creating default account with sample data');
      const defaultAccountName = `${user.fullName.split(' ')[0] || 'Personal'} Account`;
      await createTradingAccount(
        user.id,
        {
          name: defaultAccountName,
          startingBalance: 50000,
          currency: 'USD',
        },
        { makeDefault: true, seedSampleData: true }
      );
      return;
    }

    console.log('[Supabase] Ensuring SWOT and evolution entries exist for all accounts');
    await Promise.all(accounts.map((account) => Promise.all([ensureSwotExists(user.id, account.id), ensureEvolutionExists(user.id, account.id)])));
  } catch (err) {
    console.error('[Supabase] Error during user bootstrap:', err);
    throw err;
  }
};
