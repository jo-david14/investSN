// ============================================================
// Client Supabase côté NAVIGATEUR (composants "use client")
// ------------------------------------------------------------
// Utilise les variables NEXT_PUBLIC_* : visibles dans le bundle
// client, SÛR uniquement parce que la Row Level Security de la
// base restreint la clé anon à la lecture publique.
// Pour le serveur → lib/supabase-server.ts.
// ============================================================

import { createBrowserClient } from "@supabase/ssr";

// Instance unique partagée par toutes les pages data
export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
