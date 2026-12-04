import { supabase, BUCKET } from "./supabase";

// Every piece of app data (users, videos, books, past papers, access unlocks,
// settings) is one row in the "app_data" table: key + JSON value.
// Same idea as before, now stored in Supabase (Postgres).

export async function loadJSON(key, fallback) {
  try {
    const { data, error } = await supabase
      .from("app_data")
      .select("value")
      .eq("key", key)
      .maybeSingle();
    if (error) throw error;
    return data ? data.value : fallback;
  } catch (e) {
    console.error("load failed:", key, e);
    return fallback;
  }
}

export async function saveJSON(key, value) {
  try {
    const { error } = await supabase
      .from("app_data")
      .upsert({ key, value, updated_at: new Date().toISOString() });
    if (error) throw error;
  } catch (e) {
    console.error("save failed:", key, e);
  }
}

// Uploads a real file (video / PDF) to Supabase Storage and returns its URL.
export async function uploadFile(file) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${Date.now()}-${safeName}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type || undefined, upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
