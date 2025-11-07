import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import type { Evolution, SWOT, Trade, TradingAccount, UserSettings } from '../types';
import { setInitialized } from './appSlice';
import type { RootState } from './index';
import {
  fetchTradingAccounts as fetchTradingAccountsFromSupabase,
  fetchUserSettings as fetchUserSettingsFromSupabase,
  fetchAccountData as fetchAccountDataFromSupabase,
  createTradingAccount as createTradingAccountSupabase,
  updateTradingAccount as updateTradingAccountSupabase,
  deleteTradingAccount as deleteTradingAccountSupabase,
  saveTrade as supabaseSaveTrade,
  deleteTrade as supabaseDeleteTrade,
  saveSwot as supabaseSaveSwot,
  saveEvolution as supabaseSaveEvolution,
  saveUserSettings as supabaseSaveUserSettings,
  removeSampleData as supabaseRemoveSampleData,
} from '../src/services/supabaseData';

interface DataState {
  tradingAccounts: TradingAccount[];
  activeTradingAccountId: string | null;
  trades: Trade[];
  swot: SWOT | null;
  evolution: Evolution | null;
  userSettings: UserSettings | null;
  includeSampleData: boolean;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
}

const initialState: DataState = {
  tradingAccounts: [],
  activeTradingAccountId: null,
  trades: [],
  swot: null,
  evolution: null,
  userSettings: null,
  includeSampleData: false,
  status: 'idle',
};

// THUNKS
export const fetchInitialDataForUser = createAsyncThunk<
  { accounts: TradingAccount[]; settings: UserSettings; activeAccountId: string | null },
  string,
  { state: RootState }
>('data/fetchInitialDataForUser', async (userId, { dispatch }) => {
  try {
    console.log('[Redux] Fetching initial data for user:', userId);
    const accounts = await fetchTradingAccountsFromSupabase(userId);
    const settings = await fetchUserSettingsFromSupabase(userId);
    const defaultAccount = accounts.find((a) => a.isDefault) || accounts[0];
    if (defaultAccount) {
      dispatch(fetchDataForAccount({ userId, accountId: defaultAccount.id }));
    } else {
      dispatch(setInitialized(true));
    }
    console.log('[Redux] Initial data loaded:', { accountsCount: accounts.length, hasSettings: !!settings, defaultAccountId: defaultAccount?.id });
    return { accounts, settings, activeAccountId: defaultAccount?.id ?? null };
  } catch (error) {
    console.error('[Redux] Error fetching initial data:', error);
    throw error;
  }
});

export const fetchDataForAccount = createAsyncThunk<
  { trades: Trade[]; swot: SWOT; evolution: Evolution; activeAccountId: string },
  { userId: string; accountId: string },
  { state: RootState }
>('data/fetchDataForAccount', async ({ userId, accountId }, { getState, dispatch }) => {
  try {
    console.log('[Redux] Fetching account data for:', { userId, accountId });
    const includeSample = (getState() as RootState).data.includeSampleData;
    const payload = await fetchAccountDataFromSupabase(userId, accountId, includeSample);
    console.log('[Redux] Account data loaded:', { tradesCount: payload.trades.length, hasSwot: !!payload.swot, hasEvolution: !!payload.evolution });
    dispatch(setInitialized(true));
    return payload;
  } catch (error) {
    console.error('[Redux] Error fetching account data:', error);
    throw error;
  }
});

export const saveTrade = createAsyncThunk<
  { trades: Trade[]; swot: SWOT; evolution: Evolution; activeAccountId: string },
  Trade,
  { state: RootState }
>('data/saveTrade', async (trade, { getState }) => {
  await supabaseSaveTrade(trade);
  const includeSample = (getState() as RootState).data.includeSampleData;
  return fetchAccountDataFromSupabase(trade.userId, trade.tradingAccountId, includeSample);
});

export const deleteTrade = createAsyncThunk<
  { trades: Trade[]; swot: SWOT; evolution: Evolution; activeAccountId: string },
  { userId: string; accountId: string; tradeId: string },
  { state: RootState }
>('data/deleteTrade', async ({ userId, accountId, tradeId }, { getState }) => {
  await supabaseDeleteTrade(userId, tradeId);
  const includeSample = (getState() as RootState).data.includeSampleData;
  return fetchAccountDataFromSupabase(userId, accountId, includeSample);
});

export const addTradingAccount = createAsyncThunk<
  TradingAccount,
  { userId: string; accountData: Omit<TradingAccount, 'id' | 'userId' | 'isDefault'> }
>('data/addTradingAccount', async ({ userId, accountData }) => {
  return createTradingAccountSupabase(userId, accountData, { makeDefault: false, seedSampleData: false });
});

export const updateTradingAccount = createAsyncThunk<
  TradingAccount[],
  { userId: string; account: TradingAccount }
>('data/updateTradingAccount', async ({ userId, account }) => updateTradingAccountSupabase(userId, account));

export const deleteTradingAccount = createAsyncThunk<
  TradingAccount[],
  { userId: string; accountId: string }
>('data/deleteTradingAccount', async ({ userId, accountId }) => deleteTradingAccountSupabase(userId, accountId));

export const updateSwot = createAsyncThunk('data/updateSwot', async (swot: SWOT) => supabaseSaveSwot(swot));
export const updateEvolution = createAsyncThunk('data/updateEvolution', async (evolution: Evolution) => supabaseSaveEvolution(evolution));
export const updateUserSettings = createAsyncThunk('data/updateUserSettings', async (settings: UserSettings) => supabaseSaveUserSettings(settings));

export const removeSampleData = createAsyncThunk<
  { trades: Trade[]; swot: SWOT | null; evolution: Evolution | null; activeAccountId: string | null },
  { userId: string },
  { state: RootState }
>('data/removeSampleData', async ({ userId }, { getState }) => {
  await supabaseRemoveSampleData(userId);
  const state = getState() as RootState;
  const activeAccountId = state.data.activeTradingAccountId;
  if (!activeAccountId) {
    return { trades: [], swot: null, evolution: null, activeAccountId: null };
  }
  const includeSample = state.data.includeSampleData;
  const accountData = await fetchAccountDataFromSupabase(userId, activeAccountId, includeSample);
  return accountData;
});

const dataSlice = createSlice({
  name: 'data',
  initialState,
  reducers: {
    setActiveTradingAccountById(state, action: PayloadAction<string>) {
      state.activeTradingAccountId = action.payload;
    },
    setIncludeSampleData(state, action: PayloadAction<boolean>) {
      state.includeSampleData = action.payload;
    },
    clearDataOnLogout(state) {
      Object.assign(state, initialState);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInitialDataForUser.fulfilled, (state, action) => {
        state.tradingAccounts = action.payload.accounts;
        state.userSettings = action.payload.settings;
        state.activeTradingAccountId = action.payload.activeAccountId;
        state.status = 'succeeded';
      })
      .addCase(fetchDataForAccount.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchDataForAccount.fulfilled, (state, action) => {
        state.trades = action.payload.trades;
        state.swot = action.payload.swot;
        state.evolution = action.payload.evolution;
        state.activeTradingAccountId = action.payload.activeAccountId;
        state.status = 'succeeded';
      })
      .addCase(fetchDataForAccount.rejected, (state, action) => {
        console.error('[Redux] fetchDataForAccount rejected:', action.error);
        state.status = 'failed';
      })
      .addCase(fetchInitialDataForUser.rejected, (state, action) => {
        console.error('[Redux] fetchInitialDataForUser rejected:', action.error);
        state.status = 'failed';
      })
      .addCase(saveTrade.fulfilled, (state, action) => {
        state.trades = action.payload.trades;
        state.swot = action.payload.swot;
        state.evolution = action.payload.evolution;
      })
      .addCase(deleteTrade.fulfilled, (state, action) => {
        state.trades = action.payload.trades;
        state.swot = action.payload.swot;
        state.evolution = action.payload.evolution;
      })
      .addCase(addTradingAccount.fulfilled, (state, action) => {
        state.tradingAccounts.push(action.payload);
        if (!state.activeTradingAccountId) {
          state.activeTradingAccountId = action.payload.id;
        }
      })
      .addCase(updateTradingAccount.fulfilled, (state, action) => {
        state.tradingAccounts = action.payload;
      })
      .addCase(deleteTradingAccount.fulfilled, (state, action) => {
        state.tradingAccounts = action.payload;
        if (!action.payload.some((acc) => acc.id === state.activeTradingAccountId)) {
          state.activeTradingAccountId = action.payload[0]?.id ?? null;
        }
      })
      .addCase(updateSwot.fulfilled, (state, action) => {
        state.swot = action.payload;
      })
      .addCase(updateEvolution.fulfilled, (state, action) => {
        state.evolution = action.payload;
      })
      .addCase(updateUserSettings.fulfilled, (state, action) => {
        state.userSettings = action.payload;
      })
      .addCase(removeSampleData.fulfilled, (state, action) => {
        if (action.payload.activeAccountId) {
          state.trades = action.payload.trades;
          state.swot = action.payload.swot;
          state.evolution = action.payload.evolution;
        } else {
          state.trades = [];
        }
      });
  },
});

export const { setActiveTradingAccountById, setIncludeSampleData, clearDataOnLogout } = dataSlice.actions;
export default dataSlice.reducer;
