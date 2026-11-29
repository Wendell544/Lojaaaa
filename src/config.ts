/**
 * ─────────────────────────────────────────────────────────────────────────
 *  CONFIGURAÇÃO DO SUPABASE
 *  Supabase → Project Settings → API (ou "Connect"):
 *   - SUPABASE_URL      → Project URL  (ex.: https://abcdefgh.supabase.co)
 *   - SUPABASE_ANON_KEY → chave "anon" / "publishable" (pode ficar pública)
 *
 *  Com os dois vazios, o site funciona em MODO DEMONSTRAÇÃO:
 *  usa os produtos de exemplo e o painel /admin aceita qualquer e-mail com a senha "demo"
 *  (as alterações ficam salvas só no navegador).
 * ─────────────────────────────────────────────────────────────────────────
 */
export const SUPABASE_URL = 'https://kjofxoskgkkyezmqowsx.supabase.co'
export const SUPABASE_ANON_KEY = 'sb_publishable_kEILqaBm8phI6oG6lcGmTw_MtVvp5o8'

/** Nome do "bucket" do Supabase Storage onde ficam as fotos */
export const SUPABASE_BUCKET = 'loja-fotos'

/** Minutos sem uso até o painel sair sozinho */
export const ADMIN_IDLE_MINUTES = 30

export const supabaseConfigured = () => Boolean(SUPABASE_URL.trim() && SUPABASE_ANON_KEY.trim())
