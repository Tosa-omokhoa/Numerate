import { createClient } from "@supabase/supabase-js";

// Populate these in a .env.local file (see .env.example).
// Never commit real values; VITE_ prefixed vars are exposed to the client,
// which is fine here since the anon key is meant to be public and
// row-level security policies do the actual access control in Supabase.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

// Suggested tables (create these in the Supabase SQL editor):
//
// reports
//   id            uuid primary key default gen_random_uuid()
//   user_id       uuid references auth.users
//   dataset_name  text
//   focus_mode    text
//   report_json   jsonb
//   created_at    timestamptz default now()
//
// Enable RLS and add a policy so users can only select/insert their own rows:
//   using (auth.uid() = user_id)

export async function saveReport({ userId, datasetName, focusMode, reportJson }) {
  if (!supabase) throw new Error("Supabase is not configured yet.");
  const { data, error } = await supabase
    .from("reports")
    .insert({
      user_id: userId,
      dataset_name: datasetName,
      focus_mode: focusMode,
      report_json: reportJson
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function listReports(userId) {
  if (!supabase) throw new Error("Supabase is not configured yet.");
  const { data, error } = await supabase
    .from("reports")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}
