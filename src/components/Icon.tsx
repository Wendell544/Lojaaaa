import type { SVGProps } from 'react'

/** Ícones em traço fino, desenhados para combinar com a tipografia */
const PATHS = {
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.25" />
      <path d="m15.3 15.3 5.2 5.2" />
    </>
  ),
  menu: <path d="M3.5 8.5h17M3.5 15.5h17" />,
  close: <path d="m5.5 5.5 13 13m0-13-13 13" />,
  instagram: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.75" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.1" cy="6.9" r="0.55" fill="currentColor" stroke="none" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M20.4 11.7a8.4 8.4 0 0 1-12.3 7.4l-4.3 1.2 1.2-4.1a8.4 8.4 0 1 1 15.4-4.5Z" />
      <path
        d="M9.1 7.9c.2-.4.4-.4.7-.4h.5c.2 0 .4 0 .5.4l.7 1.7c.1.2 0 .4-.1.5l-.5.6c-.1.1-.2.3-.1.5.3.6.8 1.3 1.4 1.8.7.6 1.3.9 1.7 1 .2.1.4 0 .5-.1l.6-.7c.2-.2.3-.2.6-.1l1.6.8c.2.1.4.2.4.3.1.2 0 .9-.3 1.3-.4.4-1.2.9-2 .8-1.1-.1-2.6-.7-3.8-1.8C10.2 13.1 9.3 11.8 9 10.7c-.3-1.2-.1-2.3.1-2.8Z"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  arrowLeft: <path d="M20 12H4.5m5-5.5L4 12l5.5 5.5" />,
  arrowRight: <path d="M4 12h15.5M14.5 6.5 20 12l-5.5 5.5" />,
  arrowUpRight: <path d="M7 17 17 7M8.5 7H17v8.5" />,
  chevronDown: <path d="m6 9.5 6 6 6-6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  zoom: (
    <>
      <circle cx="10.5" cy="10.5" r="6.25" />
      <path d="m15.3 15.3 5.2 5.2M10.5 8v5M8 10.5h5" />
    </>
  ),
  share: <path d="M12 3.5v12M7.5 8 12 3.5 16.5 8M5 12.5v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />,
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
      <path d="m4 6.5 8 6.5 8-6.5" />
    </>
  ),
  phone: (
    <path d="M7.4 3.8 9.6 4.3l1.1 4.1-1.9 1.4a12 12 0 0 0 5.4 5.4l1.4-1.9 4.1 1.1.5 2.2a2 2 0 0 1-2 2.3A15.6 15.6 0 0 1 3.5 5.8a2 2 0 0 1 2.3-2Z" />
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.25" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  // valores da marca
  coelho: (
    <>
      <path d="M9.3 9.6C8 7 7.4 3.6 8.6 3.2c1.3-.4 2.4 3 2.7 5.9M14.7 9.6c1.3-2.6 1.9-6 .7-6.4-1.3-.4-2.4 3-2.7 5.9" />
      <path d="M12 20.5c-3.6 0-6-2.4-6-5.4C6 11.7 8.7 9.5 12 9.5s6 2.2 6 5.6c0 3-2.4 5.4-6 5.4Z" />
      <circle cx="9.7" cy="14.3" r="0.6" fill="currentColor" stroke="none" />
      <circle cx="14.3" cy="14.3" r="0.6" fill="currentColor" stroke="none" />
      <path d="M11.2 16.6c.5.4 1.1.4 1.6 0" />
    </>
  ),
  lupa: (
    <>
      <circle cx="10.5" cy="10.5" r="6.25" />
      <path d="m15.3 15.3 5.2 5.2" />
      <path d="M10.5 7.3c.3 1.6 1.6 2.9 3.2 3.2-1.6.3-2.9 1.6-3.2 3.2-.3-1.6-1.6-2.9-3.2-3.2 1.6-.3 2.9-1.6 3.2-3.2Z" />
    </>
  ),
  diamante: (
    <>
      <path d="M6.5 4.5h11l3.5 5-9 10.5L3 9.5l3.5-5Z" />
      <path d="M3 9.5h18M9 4.5l-1.5 5L12 20l4.5-10.5-1.5-5" />
    </>
  ),
  folha: (
    <>
      <path d="M5 19c0-8 5-13.5 14.5-14 .3 9.5-5 14.5-13 14.5" />
      <path d="M5 19c3-4 6.5-7 10-9" />
    </>
  ),
  coracao: <path d="M12 19.5s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 6.8a4.2 4.2 0 0 1 7.5 2.7c0 5.4-7.5 10-7.5 10Z" />,
  gota: <path d="M12 3.5s6 6.5 6 10.6a6 6 0 0 1-12 0C6 10 12 3.5 12 3.5Z" />,
  estrela: (
    <path d="m12 3.8 2.4 5.1 5.6.6-4.2 3.8 1.2 5.5L12 16l-5 2.8 1.2-5.5L4 9.5l5.6-.6L12 3.8Z" />
  ),
  presente: (
    <>
      <rect x="4" y="9" width="16" height="11" rx="1" />
      <path d="M3.5 9h17M12 9v11M12 9c-1-3-5.5-4.5-5.5-2 0 1.5 2.5 2 5.5 2Zm0 0c1-3 5.5-4.5 5.5-2 0 1.5-2.5 2-5.5 2Z" />
    </>
  ),
  // redes sociais
  tiktok: (
    <path d="M14 3.5v11.2a3.3 3.3 0 1 1-3.3-3.3M14 3.5c.4 2.6 2.2 4.3 5 4.5" />
  ),
  facebook: <path d="M14.5 8H16V4.6h-2.3c-2.3 0-3.7 1.4-3.7 3.8V11H8v3.3h2V20.5h3.4v-6.2h2.3l.4-3.3h-2.7V8.9c0-.6.3-.9 1.1-.9Z" />,
  pinterest: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M10.6 9.3c.4-1.4 3.8-1.8 4.3.5.5 2.5-1.5 4.7-3.3 4.1-1-.3-1.2-1.4-.9-2.3M11.3 12.6 9.5 20" />
    </>
  ),
  youtube: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="3.5" />
      <path d="m10.5 9.5 4 2.5-4 2.5v-5Z" fill="currentColor" stroke="none" />
    </>
  ),
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 20, ...props }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {PATHS[name]}
    </svg>
  )
}
