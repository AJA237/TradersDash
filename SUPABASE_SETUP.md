# Supabase Setup Guide for Trader's Dash

## Quick Fix for "Could not find the table 'public.user_settings'"

The error you're seeing means the Supabase tables haven't been created yet. Here's how to fix it:

### Step 1: Run the Migration SQL

1. Open your Supabase Dashboard
2. Go to **SQL Editor**
3. Copy and paste the contents of `supabase-migration.sql`
4. Click **Run** to execute the migration

This will create all required tables:
- `profiles`
- `trading_accounts`
- `trades`
- `swot`
- `evolutions`
- `user_settings`

### Step 2: Verify Tables Were Created

1. In Supabase Dashboard, go to **Table Editor**
2. You should see all 6 tables listed
3. Each table should have Row Level Security (RLS) enabled

### Step 3: Check Your Environment Variables

Make sure your `.env.local` file has:
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### Step 4: Restart Your Dev Server

After creating the tables, restart `npm run dev` to see the changes.

## What Changed

The app now:
- ✅ **Gracefully handles missing tables** - Returns default values instead of crashing
- ✅ **Shows detailed console logs** - All Supabase operations are logged with `[Supabase]` prefix
- ✅ **Provides SQL in console** - If a table is missing, the SQL to create it is logged
- ✅ **Works without all tables** - You can use the app even if some tables are missing (with limited functionality)

## Console Logging

All database operations now log to the browser console and terminal:
- `[Supabase]` - Database operations
- `[Redux]` - State management operations
- `[Auth]` - Authentication operations

Check your browser's Developer Console (F12) and terminal for detailed logs.

## Troubleshooting

If you still see errors:
1. Check the browser console for detailed error messages
2. Verify your Supabase project URL and anon key are correct
3. Ensure RLS policies are created (the migration SQL includes them)
4. Check that your Supabase project has the `auth.users` table (created automatically by Supabase Auth)

