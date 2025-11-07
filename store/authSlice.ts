import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import type { User as SupabaseAuthUser } from '@supabase/supabase-js';
import type { User } from '../types';
import { supabase } from '../src/services/supabaseClient';
import { bootstrapUser } from '../src/services/supabaseData';
import { fetchInitialDataForUser, clearDataOnLogout } from './dataSlice';
import { setInitialized } from './appSlice';
import type { AppDispatch } from './index';

interface AuthState {
  currentUser: User | null;
}

const initialState: AuthState = {
  currentUser: null,
};

type ProfileRow = {
  id: string;
  email: string | null;
  full_name: string | null;
};

// Helper to check if error is due to missing table
const isMissingTableError = (error: any): boolean => {
  if (!error) return false;
  const message = error.message?.toLowerCase() || '';
  const code = error.code || '';
  return (
    code === '42P01' ||
    message.includes('schema cache') ||
    message.includes('does not exist') ||
    (message.includes('relation') && message.includes('does not exist'))
  );
};

const resolveFullName = ({
  override,
  metadata,
  email,
}: {
  override?: string | null;
  metadata?: string | null;
  email?: string | null;
}) => {
  if (override && override.trim()) return override.trim();
  if (metadata && metadata.trim()) return metadata.trim();
  if (email) return email.split('@')[0] || 'Trader';
  return 'Trader';
};

const ensureProfile = async (authUser: SupabaseAuthUser, fullNameOverride?: string) => {
  const desiredName = resolveFullName({
    override: fullNameOverride,
    metadata: authUser.user_metadata?.full_name,
    email: authUser.email,
  });
  try {
    const { data: existingData, error: selectError } = await supabase
      .from('profiles')
      .select('id, email, full_name')
      .eq('id', authUser.id)
      .maybeSingle();

    if (selectError && isMissingTableError(selectError)) {
      console.warn('[Auth] Profiles table does not exist. Using in-memory profile.');
      console.warn('[Auth] SQL to create table:', `
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are private"
  ON profiles
  FOR ALL
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);
      `);
      return {
        id: authUser.id,
        email: authUser.email ?? null,
        full_name: desiredName,
      };
    }

    const existing = existingData as ProfileRow | null;

    const profile: ProfileRow = {
      id: authUser.id,
      email: authUser.email ?? existing?.email ?? null,
      full_name: desiredName,
    };

    const shouldInsert = !existing || selectError?.code === 'PGRST116';

    if (shouldInsert) {
      const { data: insertedData, error: insertError } = await supabase
        .from('profiles')
        .upsert(
          {
            id: authUser.id,
            email: authUser.email,
            full_name: desiredName,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        )
        .select('id, email, full_name')
        .single();

      const inserted = insertedData as ProfileRow | null;

      if (!insertError && inserted) {
        return inserted;
      }

      if (insertError) {
        if (isMissingTableError(insertError)) {
          console.warn('[Auth] Profiles table does not exist. Using in-memory profile.');
          return profile;
        }
        console.warn('[Auth] Supabase profile upsert failed, continuing with local fallback.', insertError);
      }
      return profile;
    }

    if (existing && (existing.full_name !== desiredName || existing.email !== authUser.email)) {
      const { data: updatedData, error: updateError } = await supabase
        .from('profiles')
        .update({
          full_name: desiredName,
          email: authUser.email,
          updated_at: new Date().toISOString(),
        })
        .eq('id', authUser.id)
        .select('id, email, full_name')
        .single();

      const updated = updatedData as ProfileRow | null;

      if (!updateError && updated) {
        return updated;
      }
      if (updateError) {
        if (isMissingTableError(updateError)) {
          console.warn('[Auth] Profiles table does not exist. Using existing profile data.');
          return existing;
        }
        console.warn('[Auth] Supabase profile update failed, using existing data.', updateError);
      }
      return {
        id: authUser.id,
        email: authUser.email ?? existing?.email ?? null,
        full_name: desiredName,
      };
    }

    return existing;
  } catch (error) {
    console.warn('Supabase profile sync skipped.', error);
    return {
      id: authUser.id,
      email: authUser.email,
      full_name: desiredName,
    };
  }
};

const buildUser = async (authUser: SupabaseAuthUser, fullNameOverride?: string) => {
  const profile = await ensureProfile(authUser, fullNameOverride);
  const user: User = {
    id: authUser.id,
    email: (profile?.email ?? authUser.email ?? '').toLowerCase(),
    fullName: resolveFullName({
      override: fullNameOverride,
      metadata: profile?.full_name ?? authUser.user_metadata?.full_name,
      email: profile?.email ?? authUser.email,
    }),
  };
  return user;
};

export const initializeApp = createAsyncThunk<User | null, void, { dispatch: AppDispatch }>(
    'auth/initializeApp',
    async (_, { dispatch }) => {
        try {
            console.log('[Auth] Initializing app, checking for existing session...');
            const { data, error: sessionError } = await supabase.auth.getSession();
            if (sessionError) {
                console.error('[Auth] Error getting session:', sessionError);
            }
            const sessionUser = data.session?.user;
            if (sessionUser) {
                console.log('[Auth] Found existing session for user:', sessionUser.email);
                const user = await buildUser(sessionUser);
                console.log('[Auth] Built user object:', { id: user.id, email: user.email, fullName: user.fullName });
                try {
                    await bootstrapUser(user);
                } catch (bootstrapError) {
                    console.error('[Auth] Error during user bootstrap:', bootstrapError);
                }
                dispatch(fetchInitialDataForUser(user.id));
                return user;
            }
            console.log('[Auth] No existing session found');
            dispatch(setInitialized(true));
            return null;
        } catch (error) {
            console.error('[Auth] Failed to initialize auth session:', error);
            dispatch(setInitialized(true));
            return null;
        }
    }
);

export const login = createAsyncThunk<User, { email: string, pass: string }, { dispatch: AppDispatch }>(
    'auth/login',
    async ({ email, pass }, { dispatch }) => {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password: pass });
        if (error || !data.user) {
            throw new Error(error?.message ?? 'Failed to sign in.');
        }
        const user = await buildUser(data.user);
        await bootstrapUser(user);
        dispatch(fetchInitialDataForUser(user.id));
        return user;
    }
);

export const signup = createAsyncThunk<User, { fullName: string, email: string, pass: string }, { dispatch: AppDispatch }>(
    'auth/signup',
     async ({ fullName, email, pass }, { dispatch }) => {
        const { data, error } = await supabase.auth.signUp({
            email,
            password: pass,
            options: {
                data: { full_name: fullName },
            },
        });
        if (error) {
            throw new Error(error.message);
        }
        if (!data.user) {
            throw new Error('Registration succeeded but verification is required. Check your email to confirm the account.');
        }
        const user = await buildUser(data.user, fullName);
        await bootstrapUser(user);
        dispatch(fetchInitialDataForUser(user.id));
        return user;
    }
);

export const signOut = createAsyncThunk('auth/signOut', async (_, { dispatch }) => {
    await supabase.auth.signOut();
    dispatch(clearDataOnLogout());
    dispatch(setInitialized(true));
    return null;
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCurrentUser(state, action: PayloadAction<User | null>) {
        state.currentUser = action.payload;
    }
  },
  extraReducers: (builder) => {
    const handleAuthSuccess = (state: AuthState, action: PayloadAction<User | null>) => {
        if (action.payload) {
            state.currentUser = action.payload;
        }
    };
    builder
        .addCase(initializeApp.fulfilled, handleAuthSuccess)
        .addCase(login.fulfilled, handleAuthSuccess)
        .addCase(signup.fulfilled, handleAuthSuccess)
        .addCase(signOut.fulfilled, (state) => {
            state.currentUser = null;
        });
  },
});

export const { setCurrentUser } = authSlice.actions;
export default authSlice.reducer;