/// <reference types="vite/client" />

declare const __SITE_URL__: string

/** Conteúdo do site (Supabase ou, sem Supabase, a loja de exemplo) — ver scripts/content-plugin.ts */
declare module 'virtual:content' {
  const content: import('./data/types').SiteContent
  export default content
}

/** Sempre a loja de exemplo da pasta /content (painel: importar exemplos e modo demonstração) */
declare module 'virtual:exemplo' {
  const content: import('./data/types').SiteContent
  export default content
}
