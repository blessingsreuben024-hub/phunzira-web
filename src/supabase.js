import { createClient } from "@supabase/supabase-js";

// These two values come from Supabase: Project Settings > API.
// Locally they live in .env, on Vercel in Settings > Environment Variables.
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  console.error("Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY");
}

export const supabase = createClient(url || "http://missing", anonKey || "missing");
export const BUCKET = "materials";
