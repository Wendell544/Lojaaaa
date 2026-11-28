/// <reference types="vite/client" />

declare const __SITE_URL__: string

declare module 'virtual:content' {
  const content: import('./data/types').SiteContent
  export default content
}
