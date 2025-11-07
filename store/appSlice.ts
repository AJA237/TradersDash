import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { View, JournalFilter } from '../types';

interface AppState {
  view: View;
  journalFilter: JournalFilter | null;
  journalDateFilter: string | null; // YYYY-MM-DD
  isInitialized: boolean;
}

const initialState: AppState = {
  view: 'dashboard',
  journalFilter: null,
  journalDateFilter: null,
  isInitialized: false,
};

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    setView(state, action: PayloadAction<View>) {
      state.view = action.payload;
      if (action.payload !== 'journal' && action.payload !== 'calendar') {
        state.journalFilter = null;
        state.journalDateFilter = null;
      }
    },
    setJournalFilter(state, action: PayloadAction<JournalFilter | null>) {
      state.journalFilter = action.payload;
      if(action.payload) {
        state.journalDateFilter = null;
      }
    },
    setJournalDateFilter(state, action: PayloadAction<string | null>) {
        state.journalDateFilter = action.payload;
        if(action.payload) {
            state.journalFilter = null;
        }
    },
    setInitialized(state, action: PayloadAction<boolean>) {
        state.isInitialized = action.payload;
    }
  },
});

export const { setView, setJournalFilter, setJournalDateFilter, setInitialized } = appSlice.actions;
export default appSlice.reducer;