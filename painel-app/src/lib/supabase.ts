import { createClient } from '@supabase/supabase-js'

// Chave PÚBLICA (publishable), a mesma do site. Quem protege os dados é o login e o RLS no banco.
export const supabase = createClient(
  'https://vmtkemyvpesduoadbxca.supabase.co',
  'sb_publishable_w4xlfdyX8LBoOeKbpt9KQA_RY3JMh4t',
)

/** Sai só deste navegador, sem derrubar os outros aparelhos. */
export const sair = () => supabase.auth.signOut({ scope: 'local' })
