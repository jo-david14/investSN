// ============================================================
// Client Supabase côté serveur (route API / Server Components)
// ------------------------------------------------------------
// On réutilise les mêmes variables NEXT_PUBLIC_* : la RLS autorise
// la lecture publique (anon), donc l'accès en lecture fonctionne
// aussi bien côté serveur que client. Aucune clé secrète nécessaire.
// ============================================================

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let _client: SupabaseClient | null = null;

export function getSupabaseServer(): SupabaseClient {
  if (_client) return _client;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Variables Supabase manquantes (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY)"
    );
  }

  _client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return _client;
}
