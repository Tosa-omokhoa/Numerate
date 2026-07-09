# Numerate

Upload a CSV, get back a plain-language narrative report with charts and a recommendation, written by Claude.

## What's built (Phase 2)

- Real CSV upload with drag-and-drop, parsed client-side with Papa Parse
- Automatic column type detection (numeric, date, boolean, categorical, identifier), with manual override
- Null-rate and outlier flags surfaced before analysis runs
- Three focus modes: Trend Report, Comparison Report, Executive Summary
- Analysis routed through a Vercel serverless function (`api/analyze.js`) so the Anthropic API key never reaches the browser
- Optional Supabase accounts (magic link email sign-in) with report history

## Setup

```bash
npm install
cp .env.example .env.local
# fill in .env.local, then:
npm run dev
```

### Supabase (optional, for accounts and report history)

1. Create a project at supabase.com.
2. In the SQL editor, create the `reports` table:

```sql
create table reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users,
  dataset_name text,
  focus_mode text,
  report_json jsonb,
  created_at timestamptz default now()
);

alter table reports enable row level security;

create policy "Users can manage their own reports"
  on reports for all
  using (auth.uid() = user_id);
```

3. Copy the project URL and anon key into `.env.local`.

### Anthropic API key

`api/analyze.js` only runs once this project is deployed on Vercel (or run locally with `vercel dev`), since it's a serverless function. Add `ANTHROPIC_API_KEY` in your Vercel project's environment variables, not in `.env.local`, so it never ships to the client.

## Roadmap

- **Phase 3**: follow-up question threads on a generated report, PDF and Excel export, shareable report links
- **Phase 4**: PowerPoint export, team workspaces, Excel/Google Sheets input
- **Phase 5**: public API tier for developers to call the analysis endpoint directly

## Stack

React + Vite, Papa Parse, Recharts, Supabase (auth + Postgres), Vercel serverless functions, Claude (Sonnet).
