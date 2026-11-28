/**
 * Gera as fotos de EXEMPLO da vitrine (still-life em tons nude), para o site já nascer bonito.
 * O cliente substitui tudo pelo painel /admin. Uso: npm run images:exemplo
 *
 * Cada cena é um SVG desenhado aqui e convertido em WebP pelo sharp, como uma foto enviada pelo painel.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import sharp from 'sharp'

const OUT = resolve(import.meta.dirname, '../content/uploads')
mkdirSync(OUT, { recursive: true })

/* ---------- cores ---------- */
const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const rgbToHex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
/** amt > 0 clareia (mistura com branco), amt < 0 escurece */
const shade = (hex, amt) => {
  const c = hexToRgb(hex)
  return rgbToHex(c.map((v) => (amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))))
}

let uid = 0
const id = (p) => `${p}${++uid}`

/* ---------- gradientes ---------- */
function cylGrad(color, defs, { hi = 0.32, dark = -0.38 } = {}) {
  const g = id('cyl')
  defs.push(`<linearGradient id="${g}" x1="0" x2="1" y1="0" y2="0">
    <stop offset="0" stop-color="${shade(color, dark)}"/>
    <stop offset="0.12" stop-color="${shade(color, -0.12)}"/>
    <stop offset="0.3" stop-color="${shade(color, hi)}"/>
    <stop offset="0.45" stop-color="${shade(color, hi * 0.45)}"/>
    <stop offset="0.75" stop-color="${shade(color, -0.12)}"/>
    <stop offset="1" stop-color="${shade(color, dark - 0.08)}"/>
  </linearGradient>`)
  return `url(#${g})`
}
const METALS = {
  gold: ['#7d5d34', '#b8915a', '#f1dcae', '#d2ae76', '#9c7744', '#5f4526'],
  rosegold: ['#86574a', '#c18f7d', '#f4d6c9', '#d29d8a', '#9a6555', '#6a4035'],
  silver: ['#6f6c69', '#a9a6a2', '#f2f0ec', '#c9c6c1', '#8b8884', '#5c5956'],
  black: ['#090909', '#262626', '#5a5a5a', '#303030', '#151515', '#050505'],
}
function metalGrad(kind, defs, vertical = false) {
  const s = METALS[kind]
  const g = id('mt')
  defs.push(`<linearGradient id="${g}" x1="0" x2="${vertical ? 0 : 1}" y1="0" y2="${vertical ? 1 : 0}">
    <stop offset="0" stop-color="${s[0]}"/><stop offset="0.16" stop-color="${s[1]}"/>
    <stop offset="0.33" stop-color="${s[2]}"/><stop offset="0.5" stop-color="${s[3]}"/>
    <stop offset="0.78" stop-color="${s[4]}"/><stop offset="1" stop-color="${s[5]}"/>
  </linearGradient>`)
  return `url(#${g})`
}
const material = (m, defs) => (METALS[m] ? metalGrad(m, defs) : cylGrad(m, defs))

function glassGrad(tint, defs) {
  const g = id('gl')
  defs.push(`<linearGradient id="${g}" x1="0" x2="1" y1="0" y2="0">
    <stop offset="0" stop-color="${shade(tint, -0.25)}" stop-opacity="0.55"/>
    <stop offset="0.1" stop-color="${shade(tint, 0.5)}" stop-opacity="0.35"/>
    <stop offset="0.22" stop-color="#ffffff" stop-opacity="0.55"/>
    <stop offset="0.32" stop-color="${shade(tint, 0.6)}" stop-opacity="0.18"/>
    <stop offset="0.85" stop-color="${shade(tint, 0.3)}" stop-opacity="0.22"/>
    <stop offset="1" stop-color="${shade(tint, -0.3)}" stop-opacity="0.5"/>
  </linearGradient>`)
  return `url(#${g})`
}
function highlight(x, y, w, h, op = 0.5) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" fill="#fff" opacity="${op}" filter="url(#soft)"/>`
}

/* ---------- objetos (base no ponto 0,0; altura ~600) ---------- */
const OBJ = {
  lipstick({ color = '#a65a4e', metal = 'gold' }, defs) {
    const bullet = cylGrad(color, defs, { hi: 0.28 })
    return `
      <rect x="-74" y="-300" width="148" height="300" rx="10" fill="${metalGrad(metal, defs)}"/>
      <rect x="-74" y="-36" width="148" height="10" fill="#000" opacity="0.08"/>
      <rect x="-60" y="-385" width="120" height="90" rx="4" fill="${metalGrad(metal, defs)}" opacity="0.92"/>
      <path d="M-50 -380 L-50 -505 Q-50 -545 -14 -540 L50 -468 L50 -380 Z" fill="${bullet}"/>
      <path d="M-50 -505 Q-50 -545 -14 -540 L50 -468 L42 -462 L-12 -522 Q-38 -526 -42 -500 Z" fill="#fff" opacity="0.16"/>
      ${highlight(-34, -500, 10, 110, 0.35)}`
  },
  lipstickCap({ metal = 'gold' }, defs) {
    return `<g transform="rotate(-90)"><rect x="-70" y="-330" width="140" height="330" rx="10" fill="${metalGrad(metal, defs)}"/>
      ${highlight(-40, -300, 12, 250, 0.3)}</g>`
  },
  perfume({ liquid = '#d39a5c', cap = 'black', tall = false }, defs) {
    const h = tall ? 520 : 420
    const glass = glassGrad(liquid, defs)
    const liq = id('lq')
    defs.push(`<linearGradient id="${liq}" x1="0" x2="1"><stop offset="0" stop-color="${shade(liquid, -0.3)}"/>
      <stop offset="0.3" stop-color="${shade(liquid, 0.2)}"/><stop offset="0.7" stop-color="${liquid}"/>
      <stop offset="1" stop-color="${shade(liquid, -0.35)}"/></linearGradient>`)
    const w = tall ? 150 : 175
    return `
      <rect x="${-w}" y="${-h}" width="${w * 2}" height="${h}" rx="26" fill="${glass}" stroke="#fff" stroke-opacity="0.55" stroke-width="3"/>
      <rect x="${-w + 20}" y="${-h + 95}" width="${(w - 20) * 2}" height="${h - 120}" rx="16" fill="url(#${liq})" opacity="0.88"/>
      <rect x="${-w + 20}" y="-34" width="${(w - 20) * 2}" height="18" rx="9" fill="#fff" opacity="0.25"/>
      <rect x="-82" y="${-h * 0.55}" width="164" height="74" rx="2" fill="#fbf7f2" opacity="0.9"/>
      <rect x="-50" y="${-h * 0.55 + 26}" width="100" height="6" fill="#1f1f1f" opacity="0.55"/>
      <rect x="-30" y="${-h * 0.55 + 44}" width="60" height="3" fill="#1f1f1f" opacity="0.35"/>
      ${highlight(-w + 34, -h + 30, 16, h - 70, 0.55)}
      <rect x="-38" y="${-h - 40}" width="76" height="44" fill="${metalGrad('gold', defs)}"/>
      <rect x="-98" y="${-h - 190}" width="196" height="152" rx="10" fill="${material(cap, defs)}"/>
      ${highlight(-70, -h - 176, 12, 120, 0.25)}`
  },
  perfumeRound({ liquid = '#e2b1a6', cap = 'gold' }, defs) {
    const glass = glassGrad(liquid, defs)
    const rg = id('rg')
    defs.push(`<radialGradient id="${rg}" cx="0.38" cy="0.4" r="0.7"><stop offset="0" stop-color="${shade(liquid, 0.35)}"/>
      <stop offset="0.6" stop-color="${liquid}"/><stop offset="1" stop-color="${shade(liquid, -0.35)}"/></radialGradient>`)
    const clip = id('cp')
    defs.push(`<clipPath id="${clip}"><rect x="-200" y="-300" width="400" height="300"/></clipPath>`)
    return `
      <circle cx="0" cy="-205" r="200" fill="${glass}" stroke="#fff" stroke-opacity="0.55" stroke-width="3"/>
      <circle cx="0" cy="-205" r="176" fill="url(#${rg})" opacity="0.9" clip-path="url(#${clip})"/>
      <ellipse cx="0" cy="-300" rx="168" ry="10" fill="#fff" opacity="0.18" clip-path="url(#${clip})"/>
      <ellipse cx="-90" cy="-300" rx="26" ry="80" fill="#fff" opacity="0.5" filter="url(#soft)" transform="rotate(25 -90 -300)"/>
      <rect x="-40" y="-446" width="80" height="46" fill="${metalGrad('gold', defs)}"/>
      <circle cx="0" cy="-520" r="92" fill="${material(cap, defs)}"/>
      ${highlight(-50, -580, 22, 70, 0.4)}`
  },
  jar({ body = '#efe2da', lid = 'gold', wide = 200 }, defs) {
    const w = wide
    const top = id('tp')
    defs.push(`<radialGradient id="${top}" cx="0.4" cy="0.3" r="0.8"><stop offset="0" stop-color="#fff" stop-opacity="0.65"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`)
    return `
      <path d="M${-w} -210 L${-w} -18 Q${-w} 0 ${-w + 30} 0 L${w - 30} 0 Q${w} 0 ${w} -18 L${w} -210 Z" fill="${cylGrad(body, defs, { hi: 0.4, dark: -0.22 })}"/>
      <ellipse cx="0" cy="-210" rx="${w}" ry="24" fill="${shade(body, -0.12)}"/>
      <rect x="${-w - 8}" y="-318" width="${(w + 8) * 2}" height="110" rx="12" fill="${material(lid, defs)}"/>
      <ellipse cx="0" cy="-318" rx="${w + 8}" ry="28" fill="${material(lid, defs)}"/>
      <ellipse cx="0" cy="-318" rx="${w + 8}" ry="28" fill="url(#${top})"/>
      <rect x="-90" y="-150" width="180" height="2" fill="#1f1f1f" opacity="0.4"/>
      <rect x="-56" y="-128" width="112" height="2" fill="#1f1f1f" opacity="0.25"/>`
  },
  dropper({ glass = '#b97a43', bulb = 'black', collar = 'gold' }, defs) {
    const g = id('dg')
    defs.push(`<linearGradient id="${g}" x1="0" x2="1"><stop offset="0" stop-color="${shade(glass, -0.45)}"/>
      <stop offset="0.2" stop-color="${shade(glass, 0.15)}"/><stop offset="0.3" stop-color="${shade(glass, 0.55)}"/>
      <stop offset="0.45" stop-color="${glass}"/><stop offset="0.8" stop-color="${shade(glass, -0.2)}"/>
      <stop offset="1" stop-color="${shade(glass, -0.5)}"/></linearGradient>`)
    return `
      <path d="M-118 -250 Q-118 -330 -50 -335 L50 -335 Q118 -330 118 -250 L118 -20 Q118 0 98 0 L-98 0 Q-118 0 -118 -20 Z" fill="url(#${g})" opacity="0.96"/>
      <rect x="-84" y="-200" width="168" height="98" fill="#fbf7f2" opacity="0.92"/>
      <rect x="-52" y="-164" width="104" height="6" fill="#1f1f1f" opacity="0.55"/>
      <rect x="-34" y="-144" width="68" height="3" fill="#1f1f1f" opacity="0.35"/>
      ${highlight(-92, -300, 14, 260, 0.45)}
      <rect x="-52" y="-400" width="104" height="70" rx="6" fill="${metalGrad(collar, defs)}"/>
      <path d="M-34 -400 L-34 -500 Q-34 -560 0 -560 Q34 -560 34 -500 L34 -400 Z" fill="${material(bulb, defs)}"/>
      ${highlight(-20, -540, 9, 110, 0.3)}`
  },
  pump({ body = '#d9cbbf', cap = 'black' }, defs) {
    return `
      <rect x="-128" y="-520" width="256" height="520" rx="36" fill="${cylGrad(body, defs, { hi: 0.35, dark: -0.25 })}"/>
      ${highlight(-96, -490, 16, 440, 0.32)}
      <rect x="-82" y="-330" width="164" height="2" fill="#1f1f1f" opacity="0.45"/>
      <rect x="-58" y="-305" width="116" height="2" fill="#1f1f1f" opacity="0.3"/>
      <rect x="-60" y="-280" width="120" height="2" fill="#1f1f1f" opacity="0.3"/>
      <rect x="-46" y="-575" width="92" height="58" rx="8" fill="${material(cap, defs)}"/>
      <rect x="-14" y="-650" width="28" height="78" fill="${material(cap, defs)}"/>
      <path d="M-60 -690 L96 -690 Q118 -690 118 -676 L118 -664 L-60 -650 Z" fill="${material(cap, defs)}"/>`
  },
  tube({ body = '#f1ebe4', cap = 'gold' }, defs) {
    let ridges = ''
    for (let x = -108; x <= 108; x += 12) ridges += `<rect x="${x}" y="-600" width="3" height="30" fill="#000" opacity="0.06"/>`
    return `
      <rect x="-84" y="-118" width="168" height="118" rx="12" fill="${material(cap, defs)}"/>
      <path d="M-80 -116 L-116 -572 L116 -572 L80 -116 Z" fill="${cylGrad(body, defs, { hi: 0.45, dark: -0.18 })}"/>
      <rect x="-120" y="-602" width="240" height="34" rx="3" fill="${shade(body, -0.06)}"/>${ridges}
      <rect x="-60" y="-380" width="120" height="3" fill="#1f1f1f" opacity="0.45"/>
      <rect x="-40" y="-356" width="80" height="2" fill="#1f1f1f" opacity="0.3"/>
      ${highlight(-78, -540, 14, 380, 0.3)}`
  },
  compact({ metal = 'gold' }, defs) {
    const rg = id('cp')
    defs.push(`<radialGradient id="${rg}" cx="0.38" cy="0.3" r="0.85">
      <stop offset="0" stop-color="${METALS[metal][2]}"/><stop offset="0.45" stop-color="${METALS[metal][3]}"/>
      <stop offset="1" stop-color="${METALS[metal][5]}"/></radialGradient>`)
    return `
      <path d="M-250 -70 L-250 -28 A250 72 0 0 0 250 -28 L250 -70 Z" fill="${metalGrad(metal, defs)}"/>
      <ellipse cx="0" cy="-72" rx="250" ry="72" fill="url(#${rg})"/>
      <ellipse cx="0" cy="-72" rx="196" ry="56" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="2"/>
      <ellipse cx="0" cy="-72" rx="60" ry="17" fill="none" stroke="#5b4426" stroke-opacity="0.35" stroke-width="2"/>`
  },
  brush({ handle = 'black', bristle = '#b59a86' }, defs) {
    const bg = id('br')
    defs.push(`<linearGradient id="${bg}" x1="0" x2="0" y1="1" y2="0"><stop offset="0" stop-color="${shade(bristle, -0.35)}"/>
      <stop offset="0.55" stop-color="${bristle}"/><stop offset="1" stop-color="${shade(bristle, 0.45)}"/></linearGradient>`)
    let fibers = ''
    for (let i = -70; i <= 70; i += 9) fibers += `<path d="M${i * 0.9} -300 Q${i * 1.25} -420 ${i * 0.5} -${520 - Math.abs(i) * 0.6}" stroke="#fff" stroke-opacity="0.14" stroke-width="2" fill="none"/>`
    return `
      <path d="M-58 -230 L-46 -10 Q-44 0 -30 0 L30 0 Q44 0 46 -10 L58 -230 Z" fill="${material(handle, defs)}"/>
      <rect x="-72" y="-310" width="144" height="84" rx="8" fill="${metalGrad('gold', defs)}"/>
      <path d="M-80 -306 C-118 -390 -92 -530 0 -548 C92 -530 118 -390 80 -306 Z" fill="url(#${bg})"/>${fibers}`
  },
  polish({ color = '#d2a395', cap = 'black' }, defs) {
    const pg = id('pl')
    defs.push(`<linearGradient id="${pg}" x1="0" x2="1"><stop offset="0" stop-color="${shade(color, -0.35)}"/>
      <stop offset="0.25" stop-color="${shade(color, 0.3)}"/><stop offset="0.5" stop-color="${color}"/>
      <stop offset="1" stop-color="${shade(color, -0.4)}"/></linearGradient>`)
    return `
      <rect x="-120" y="-250" width="240" height="250" rx="40" fill="url(#${pg})"/>
      <rect x="-120" y="-250" width="240" height="250" rx="40" fill="${glassGrad('#ffffff', defs)}"/>
      ${highlight(-92, -228, 18, 200, 0.55)}
      <rect x="-44" y="-276" width="88" height="30" fill="${metalGrad('gold', defs)}"/>
      <rect x="-52" y="-560" width="104" height="290" rx="12" fill="${material(cap, defs)}"/>
      ${highlight(-34, -540, 10, 240, 0.25)}`
  },
  pouch({ fabric = '#d8c6b5', metal = 'gold' }, defs) {
    const pid = id('lin')
    defs.push(`<pattern id="${pid}" width="8" height="8" patternUnits="userSpaceOnUse">
      <rect width="8" height="8" fill="none"/><path d="M0 8 L8 0" stroke="#000" stroke-opacity="0.05" stroke-width="1.4"/>
      <path d="M0 0 L8 8" stroke="#fff" stroke-opacity="0.06" stroke-width="1"/></pattern>`)
    const fg = id('fb')
    defs.push(`<linearGradient id="${fg}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${shade(fabric, 0.15)}"/>
      <stop offset="1" stop-color="${shade(fabric, -0.18)}"/></linearGradient>`)
    const shape = 'M-300 0 Q-326 0 -316 -40 L-262 -380 Q-256 -404 -230 -404 L230 -404 Q256 -404 262 -380 L316 -40 Q326 0 300 0 Z'
    return `
      <path d="${shape}" fill="url(#${fg})"/><path d="${shape}" fill="url(#${pid})"/>
      <path d="M-250 -360 L250 -360" stroke="${shade(fabric, -0.3)}" stroke-width="16"/>
      <path d="M-250 -360 L250 -360" stroke="${METALS[metal][3]}" stroke-width="6" stroke-dasharray="3 3"/>
      <rect x="150" y="-376" width="44" height="30" rx="6" fill="${metalGrad(metal, defs)}"/>
      <path d="M164 -350 L158 -250 Q172 -236 186 -250 L180 -350 Z" fill="${shade(fabric, -0.38)}"/>
      <circle cx="172" cy="-262" r="5" fill="${METALS[metal][3]}"/>
      <path d="M-316 -40 Q0 -10 316 -40" fill="none" stroke="#000" stroke-opacity="0.06" stroke-width="30"/>`
  },
}

/* Objetos vistos de cima (flat-lay): centro no ponto 0,0 */
const FLAT = {
  hoops({ metal = 'gold' }, defs) {
    const ring = (cx, cy, r, w) => `
      <circle cx="${cx + 14}" cy="${cy + 18}" r="${r}" fill="none" stroke="#5b4436" stroke-opacity="0.22" stroke-width="${w}" filter="url(#shadow)"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${metalGrad(metal, defs, true)}" stroke-width="${w}"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="3" stroke-dasharray="${r * 1.2} ${r * 5}" transform="rotate(200 ${cx} ${cy})"/>`
    return ring(-120, -40, 190, 26) + ring(170, 120, 150, 22)
  },
  pearls({ metal = 'gold' }, defs) {
    const pg = id('pr')
    defs.push(`<radialGradient id="${pg}" cx="0.35" cy="0.32" r="0.75"><stop offset="0" stop-color="#ffffff"/>
      <stop offset="0.45" stop-color="#f1e8df"/><stop offset="0.85" stop-color="#c9b6a6"/><stop offset="1" stop-color="#a8927f"/></radialGradient>`)
    let out = ''
    const n = 46
    for (let i = 0; i < n; i++) {
      const t = Math.PI * 0.08 + (Math.PI * 0.84 * i) / (n - 1)
      const x = Math.cos(t) * 330
      const y = Math.sin(t) * 400 - 180 + Math.sin(t * 3) * 18
      out += `<circle cx="${x + 8}" cy="${y + 12}" r="21" fill="#5b4436" opacity="0.2" filter="url(#shadow)"/>`
      out += `<circle cx="${x}" cy="${y}" r="21" fill="url(#${pg})"/>`
    }
    out += `<rect x="290" y="-150" width="36" height="22" rx="6" fill="${metalGrad(metal, defs)}" transform="rotate(70 300 -140)"/>`
    out += `<circle cx="-305" cy="-110" r="12" fill="none" stroke="${metalGrad(metal, defs)}" stroke-width="6"/>`
    return out
  },
  ring({ metal = 'gold' }, defs) {
    const stone = id('st')
    defs.push(`<linearGradient id="${stone}" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ffffff"/>
      <stop offset="0.5" stop-color="#e7eef3"/><stop offset="1" stop-color="#b9c4cc"/></linearGradient>`)
    return `
      <circle cx="16" cy="22" r="150" fill="none" stroke="#5b4436" stroke-opacity="0.22" stroke-width="30" filter="url(#shadow)"/>
      <circle cx="0" cy="0" r="150" fill="none" stroke="${metalGrad(metal, defs, true)}" stroke-width="30"/>
      <g transform="translate(0 -150)">
        <circle cx="10" cy="16" r="64" fill="#5b4436" opacity="0.2" filter="url(#shadow)"/>
        <polygon points="0,-62 44,-44 62,0 44,44 0,62 -44,44 -62,0 -44,-44" fill="url(#${stone})" stroke="${METALS[metal][3]}" stroke-width="6"/>
        <polygon points="0,-30 22,-22 30,0 22,22 0,30 -22,22 -30,0 -22,-22" fill="#fff" opacity="0.7"/>
        <path d="M0 -62 L0 62 M-62 0 L62 0 M-44 -44 L44 44 M44 -44 L-44 44" stroke="#9fb0bc" stroke-opacity="0.45" stroke-width="2"/>
        <path d="M-18 -18 L0 -48 L18 -18 Z" fill="#fff" opacity="0.6"/>
      </g>`
  },
  comb({ tone = 'tortoise' }, defs) {
    const clip = id('cb')
    let teeth = ''
    for (let x = -300; x <= 288; x += 24) teeth += `<rect x="${x}" y="-60" width="14" height="${x > 120 ? 200 : 230}" rx="7"/>`
    defs.push(`<clipPath id="${clip}"><rect x="-320" y="-130" width="640" height="84" rx="20"/>${teeth}</clipPath>`)
    const base = tone === 'tortoise' ? '#8a5428' : '#e2cfb4'
    let spots = ''
    const rnd = mulberry(7)
    const spotColors = tone === 'tortoise' ? ['#3a2210', '#c58a47', '#5a3318', '#e0a861'] : ['#c9b08e', '#f7ecdc', '#b89c78']
    for (let i = 0; i < 46; i++) {
      spots += `<ellipse cx="${-320 + rnd() * 640}" cy="${-130 + rnd() * 300}" rx="${14 + rnd() * 40}" ry="${10 + rnd() * 26}" fill="${spotColors[i % spotColors.length]}" opacity="${0.45 + rnd() * 0.45}"/>`
    }
    return `
      <g transform="translate(14 20)" opacity="0.22" filter="url(#shadow)"><g clip-path="url(#${clip})"><rect x="-330" y="-140" width="660" height="340" fill="#5b4436"/></g></g>
      <g clip-path="url(#${clip})"><rect x="-330" y="-140" width="660" height="340" fill="${base}"/><g filter="url(#blur8)">${spots}</g>
      <rect x="-330" y="-130" width="660" height="20" fill="#fff" opacity="0.22"/></g>`
  },
  sunglasses({ frame = '#2a1d16' }, defs) {
    const lens = id('ln')
    defs.push(`<linearGradient id="${lens}" x1="0" x2="0.4" y1="0" y2="1"><stop offset="0" stop-color="#5a4334"/>
      <stop offset="0.6" stop-color="#2b211b"/><stop offset="1" stop-color="#7a6150"/></linearGradient>`)
    const eye = 'M0 0 C 20 -90 220 -110 270 -60 C 300 -30 280 90 190 110 C 100 128 -10 90 0 0 Z'
    const shapeL = `<path d="${eye}" transform="translate(-300 0)"/>`
    const shapeR = `<path d="${eye}" transform="translate(300 0) scale(-1 1)"/>`
    return `
      <g transform="translate(14 22)" fill="#5b4436" opacity="0.22" filter="url(#shadow)">${shapeL}${shapeR}</g>
      <path d="M-300 -10 L-420 160 M300 -10 L420 160" stroke="${frame}" stroke-width="14" stroke-linecap="round" opacity="0.85"/>
      <g fill="url(#${lens})" stroke="${frame}" stroke-width="20">${shapeL}${shapeR}</g>
      <path d="M-34 -40 Q0 -70 34 -40" fill="none" stroke="${frame}" stroke-width="18" stroke-linecap="round"/>
      <path d="M-250 -30 C -200 -70 -110 -70 -70 -46" stroke="#fff" stroke-opacity="0.35" stroke-width="10" fill="none" stroke-linecap="round"/>
      <path d="M250 -30 C 200 -70 110 -70 70 -46" stroke="#fff" stroke-opacity="0.25" stroke-width="10" fill="none" stroke-linecap="round"/>`
  },
}

function mulberry(seed) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* ---------- cenários ---------- */
const PALETTES = {
  blush: ['#f3e8e2', '#e4d0c6', '#d9c1b5'],
  sand: ['#f1eae2', '#e0d3c5', '#d2c2b1'],
  stone: ['#efece8', '#dcd6cf', '#cdc5bc'],
  rose: ['#f3e5e2', '#e5cdc8', '#d8b9b2'],
  linen: ['#f6f1eb', '#e8ded3', '#dcd0c2'],
  taupe: ['#ebe3dc', '#d3c6bb', '#c3b4a7'],
}

function baseDefs(w, h) {
  return [
    `<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>`,
    `<filter id="blur8" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8"/></filter>`,
    `<filter id="shadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>`,
    `<filter id="bigshadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="26"/></filter>`,
    `<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0.5  0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 0.05 0"/></filter>`,
    `<radialGradient id="light" cx="0.3" cy="0.15" r="0.9"><stop offset="0" stop-color="#fff" stop-opacity="0.55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`,
    `<linearGradient id="vignette" x1="0" x2="0" y1="0" y2="1"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#3b2a22" stop-opacity="0.12"/></linearGradient>`,
  ].concat([`<!-- ${w}x${h} -->`])
}

/** Cena "estúdio": parede + chão, objetos em pé (opcionalmente sobre pedestal ou com arco ao fundo) */
function studio({ w = 1200, h = 1500, palette = 'blush', floor = 0.7, items, podium = null, arch = null, zoom = 1.32 }) {
  const [wall, ground, deep] = PALETTES[palette]
  const defs = baseDefs(w, h)
  const fy = Math.round(h * floor)
  const wg = id('wall')
  defs.push(`<linearGradient id="${wg}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${shade(wall, 0.25)}"/><stop offset="1" stop-color="${wall}"/></linearGradient>`)
  const gg = id('grd')
  defs.push(`<linearGradient id="${gg}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${ground}"/><stop offset="1" stop-color="${deep}"/></linearGradient>`)
  let body = `<rect width="${w}" height="${fy + 40}" fill="url(#${wg})"/>
    <rect y="${fy}" width="${w}" height="${h - fy}" fill="url(#${gg})"/>
    <rect y="${fy - 18}" width="${w}" height="36" fill="${ground}" filter="url(#blur8)" opacity="0.7"/>
    <rect width="${w}" height="${h}" fill="url(#light)"/>`
  const pivotY = fy + Math.round((h - fy) * 0.42)
  body += `<g transform="translate(${w / 2} ${pivotY}) scale(${zoom}) translate(${-w / 2} ${-pivotY})">`
  if (arch) {
    const { x, width, top, color = shade(wall, -0.06) } = arch
    const r = width / 2
    body += `<path d="M${x - r + 18} ${fy + 6} L${x - r + 18} ${top + r} A${r} ${r} 0 0 1 ${x + r + 18} ${top + r} L${x + r + 18} ${fy + 6} Z" fill="#3b2a22" opacity="0.08" filter="url(#bigshadow)"/>
      <path d="M${x - r} ${fy + 2} L${x - r} ${top + r} A${r} ${r} 0 0 1 ${x + r} ${top + r} L${x + r} ${fy + 2} Z" fill="${color}"/>`
  }
  let stand = fy + Math.round((h - fy) * 0.38)
  if (podium) {
    const { x = w / 2, width = 520, height = 200, color = shade(wall, 0.1) } = podium
    const r = width / 2
    const top = stand - height
    body += `<ellipse cx="${x + 30}" cy="${stand + 10}" rx="${r + 40}" ry="46" fill="#3b2a22" opacity="0.18" filter="url(#bigshadow)"/>
      <path d="M${x - r} ${top} L${x - r} ${stand} A${r} 40 0 0 0 ${x + r} ${stand} L${x + r} ${top} Z" fill="${cylGrad(color, defs, { hi: 0.25, dark: -0.14 })}"/>
      <ellipse cx="${x}" cy="${top}" rx="${r}" ry="40" fill="${shade(color, 0.22)}"/>`
    stand = top + 6
  }
  for (const it of items) {
    const x = it.x ?? w / 2
    const y = it.y ?? stand
    const s = it.scale ?? 1
    const obj = OBJ[it.type](it.opts ?? {}, defs)
    body += `<ellipse cx="${x + 40 * s}" cy="${y + 4}" rx="${(it.shadow ?? 190) * s}" ry="${30 * s}" fill="#3b2a22" opacity="0.28" filter="url(#bigshadow)"/>`
    body += `<g transform="translate(${x} ${y}) scale(${s}) rotate(${it.rotate ?? 0})">${obj}</g>`
  }
  body += `</g><rect width="${w}" height="${h}" fill="url(#vignette)"/><rect width="${w}" height="${h}" filter="url(#grain)"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs.join('')}</defs>${body}</svg>`
}

/** Cena "flat-lay": superfície vista de cima, com sombra suave */
function flatlay({ w = 1200, h = 1500, palette = 'linen', items, dish = null, zoom = 1.12 }) {
  const [a, b] = PALETTES[palette]
  const defs = baseDefs(w, h)
  const sg = id('surf')
  defs.push(`<radialGradient id="${sg}" cx="0.35" cy="0.3" r="1"><stop offset="0" stop-color="${shade(a, 0.3)}"/><stop offset="1" stop-color="${b}"/></radialGradient>`)
  let body = `<rect width="${w}" height="${h}" fill="url(#${sg})"/><g transform="translate(${w / 2} ${h / 2}) scale(${zoom}) translate(${-w / 2} ${-h / 2})">`
  if (dish) {
    const { x = w / 2, y = h / 2, r = 420, color = shade(a, 0.35) } = dish
    const dg = id('dish')
    defs.push(`<radialGradient id="${dg}" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#fff"/><stop offset="0.8" stop-color="${color}"/><stop offset="1" stop-color="${shade(color, -0.12)}"/></radialGradient>`)
    body += `<circle cx="${x + 24}" cy="${y + 34}" r="${r}" fill="#3b2a22" opacity="0.16" filter="url(#bigshadow)"/>
      <circle cx="${x}" cy="${y}" r="${r}" fill="url(#${dg})"/>
      <circle cx="${x}" cy="${y}" r="${r * 0.82}" fill="none" stroke="#000" stroke-opacity="0.04" stroke-width="10"/>`
  }
  for (const it of items) {
    const obj = (FLAT[it.type] ?? OBJ[it.type])(it.opts ?? {}, defs)
    body += `<g transform="translate(${it.x ?? w / 2} ${it.y ?? h / 2}) scale(${it.scale ?? 1}) rotate(${it.rotate ?? 0})">${obj}</g>`
  }
  body += `</g><rect width="${w}" height="${h}" fill="url(#light)" opacity="0.6"/><rect width="${w}" height="${h}" filter="url(#grain)"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs.join('')}</defs>${body}</svg>`
}

/* ---------- catálogo de cenas ---------- */
const P = (type, opts, extra = {}) => ({ type, opts, ...extra })
const SCENES = {
  // Maquiagem
  'batom-1': studio({ palette: 'blush', podium: { width: 460, height: 170 }, items: [P('lipstick', { color: '#a65a4e' }, { scale: 1.15, shadow: 110 })] }),
  'batom-2': studio({ palette: 'rose', arch: { x: 600, width: 640, top: 180 }, items: [
    P('lipstick', { color: '#b7756a' }, { x: 470, scale: 1.05, shadow: 100 }),
    P('lipstick', { color: '#8e4a45' }, { x: 700, scale: 0.92, shadow: 100 }),
    P('lipstickCap', { metal: 'gold' }, { x: 760, y: 1240, scale: 0.85, shadow: 170 }),
  ] }),
  'esmalte-1': studio({ palette: 'sand', podium: { width: 440, height: 220 }, items: [P('polish', { color: '#d2a395' }, { scale: 1.1, shadow: 130 })] }),
  'esmalte-2': studio({ palette: 'blush', arch: { x: 600, width: 600, top: 220 }, items: [
    P('polish', { color: '#c48d80' }, { x: 470, scale: 0.95 }), P('polish', { color: '#e6cbbf', cap: 'gold' }, { x: 730, scale: 0.85 }),
  ] }),
  'po-1': studio({ palette: 'stone', podium: { width: 620, height: 160 }, items: [P('compact', { metal: 'gold' }, { scale: 1.05, shadow: 250 })] }),
  'po-2': flatlay({ palette: 'blush', dish: { r: 430 }, items: [P('compact', { metal: 'rosegold' }, { scale: 1.2, y: 820 })] }),
  'pincel-1': studio({ palette: 'taupe', podium: { width: 420, height: 160 }, items: [P('brush', {}, { scale: 1.15, shadow: 90 })] }),
  'pincel-2': studio({ palette: 'sand', arch: { x: 600, width: 620, top: 200 }, items: [
    P('brush', { bristle: '#c9ad98' }, { x: 520, scale: 1.0, shadow: 90 }), P('compact', { metal: 'gold' }, { x: 760, y: 1210, scale: 0.6 }),
  ] }),
  // Skincare
  'serum-1': studio({ palette: 'sand', podium: { width: 460, height: 200 }, items: [P('dropper', { glass: '#b97a43' }, { scale: 1.2, shadow: 130 })] }),
  'serum-2': studio({ palette: 'linen', arch: { x: 600, width: 620, top: 190 }, items: [
    P('dropper', { glass: '#c2864f' }, { x: 480, scale: 1.0 }), P('dropper', { glass: '#e7d9cc', bulb: '#f3ede6' }, { x: 720, scale: 0.85 }),
  ] }),
  'creme-1': studio({ palette: 'rose', podium: { width: 560, height: 170 }, items: [P('jar', { body: '#ecd5cc', lid: 'gold' }, { scale: 1.15, shadow: 230 })] }),
  'creme-2': studio({ palette: 'blush', arch: { x: 600, width: 660, top: 210 }, items: [
    P('jar', { body: '#f1e3db', lid: 'rosegold', wide: 190 }, { x: 520, scale: 0.95, shadow: 220 }), P('dropper', { glass: '#e6cfc4', bulb: '#f3ede6' }, { x: 790, scale: 0.75 }),
  ] }),
  'gel-1': studio({ palette: 'stone', podium: { width: 420, height: 200 }, items: [P('tube', { body: '#f2ede7', cap: 'gold' }, { scale: 1.12, shadow: 120 })] }),
  'gel-2': studio({ palette: 'linen', arch: { x: 600, width: 600, top: 200 }, items: [
    P('tube', { body: '#efe6dd', cap: 'silver' }, { x: 500, scale: 0.98 }), P('tube', { body: '#e8d5cb', cap: 'gold' }, { x: 720, scale: 0.86 }),
  ] }),
  'tonico-1': studio({ palette: 'rose', podium: { width: 440, height: 170 }, items: [P('pump', { body: '#e6cfc6', cap: 'gold' }, { scale: 1.05, shadow: 150 })] }),
  'tonico-2': studio({ palette: 'stone', arch: { x: 600, width: 640, top: 160 }, items: [P('pump', { body: '#efe2dc', cap: 'gold' }, { x: 600, scale: 1.12 })] }),
  // Perfumes
  'ambre-1': studio({ palette: 'sand', podium: { width: 520, height: 180 }, items: [P('perfume', { liquid: '#d39a5c', cap: 'black' }, { scale: 1.05, shadow: 200 })] }),
  'ambre-2': studio({ palette: 'taupe', arch: { x: 600, width: 660, top: 140 }, items: [P('perfume', { liquid: '#c98a4e', cap: 'black' }, { x: 600, scale: 1.18, shadow: 200 })] }),
  'fleur-1': studio({ palette: 'rose', podium: { width: 520, height: 180 }, items: [P('perfumeRound', { liquid: '#e2b1a6', cap: 'gold' }, { scale: 1.05, shadow: 210 })] }),
  'fleur-2': studio({ palette: 'blush', arch: { x: 600, width: 660, top: 170 }, items: [P('perfumeRound', { liquid: '#dca59b', cap: 'rosegold' }, { x: 600, scale: 1.15, shadow: 210 })] }),
  'splash-1': studio({ palette: 'linen', podium: { width: 460, height: 160 }, items: [P('perfume', { liquid: '#efe7de', cap: '#f4efe9', tall: true }, { scale: 0.98, shadow: 170 })] }),
  'splash-2': studio({ palette: 'stone', arch: { x: 600, width: 620, top: 150 }, items: [P('perfume', { liquid: '#eadfd3', cap: 'gold', tall: true }, { x: 600, scale: 1.06 })] }),
  // Cabelos
  'shampoo-1': studio({ palette: 'taupe', podium: { width: 440, height: 160 }, items: [P('pump', { body: '#d9cbbf', cap: 'black' }, { scale: 1.05, shadow: 150 })] }),
  'shampoo-2': studio({ palette: 'sand', arch: { x: 600, width: 660, top: 150 }, items: [
    P('pump', { body: '#d6c5b7', cap: 'black' }, { x: 480, scale: 0.98 }), P('pump', { body: '#efe7df', cap: 'black' }, { x: 730, scale: 0.84 }),
  ] }),
  'oleo-1': studio({ palette: 'linen', podium: { width: 440, height: 200 }, items: [P('dropper', { glass: '#a8693a', collar: 'gold' }, { scale: 1.2, shadow: 130 })] }),
  'oleo-2': studio({ palette: 'taupe', arch: { x: 600, width: 600, top: 200 }, items: [P('dropper', { glass: '#b0743f', collar: 'gold' }, { x: 600, scale: 1.25 })] }),
  'mascara-1': studio({ palette: 'stone', podium: { width: 580, height: 160 }, items: [P('jar', { body: '#e9e2da', lid: 'black', wide: 220 }, { scale: 1.08, shadow: 250 })] }),
  'mascara-2': studio({ palette: 'linen', arch: { x: 600, width: 680, top: 220 }, items: [
    P('jar', { body: '#ece5dd', lid: 'black', wide: 210 }, { x: 540, scale: 0.92, shadow: 230 }), P('pump', { body: '#d9cbbf', cap: 'black' }, { x: 840, scale: 0.7 }),
  ] }),
  // Acessórios
  'necessaire-1': studio({ palette: 'linen', floor: 0.66, items: [P('pouch', { fabric: '#d8c6b5' }, { scale: 1.15, shadow: 330 })] }),
  'necessaire-2': studio({ palette: 'rose', floor: 0.66, arch: { x: 600, width: 760, top: 200 }, items: [
    P('pouch', { fabric: '#dcbcae', metal: 'rosegold' }, { scale: 1.02, shadow: 320 }),
  ] }),
  'pente-1': flatlay({ palette: 'linen', items: [P('comb', { tone: 'tortoise' }, { rotate: -18, scale: 1.25, y: 760 })] }),
  'pente-2': flatlay({ palette: 'blush', items: [
    P('comb', { tone: 'ivory' }, { rotate: 14, scale: 1.05, y: 560 }), P('comb', { tone: 'tortoise' }, { rotate: -10, scale: 0.9, y: 1010, x: 640 }),
  ] }),
  'oculos-1': flatlay({ palette: 'sand', items: [P('sunglasses', {}, { rotate: -8, scale: 1.15, y: 760 })] }),
  'oculos-2': flatlay({ palette: 'rose', items: [P('sunglasses', { frame: '#6b4a32' }, { rotate: 10, scale: 1.0, y: 700 }), P('hoops', { metal: 'gold' }, { x: 700, y: 1180, scale: 0.55 })] }),
  // Bijuterias
  'argola-1': flatlay({ palette: 'linen', items: [P('hoops', { metal: 'gold' }, { scale: 1.2, y: 760 })] }),
  'argola-2': flatlay({ palette: 'blush', dish: { r: 470 }, items: [P('hoops', { metal: 'gold' }, { scale: 1.0, y: 760 })] }),
  'perolas-1': flatlay({ palette: 'sand', items: [P('pearls', { metal: 'gold' }, { scale: 1.2, y: 700 })] }),
  'perolas-2': flatlay({ palette: 'rose', dish: { r: 480 }, items: [P('pearls', { metal: 'gold' }, { scale: 0.95, y: 760 })] }),
  'anel-1': flatlay({ palette: 'stone', items: [P('ring', { metal: 'gold' }, { scale: 1.5, y: 820 })] }),
  'anel-2': flatlay({ palette: 'blush', dish: { r: 430 }, items: [P('ring', { metal: 'rosegold' }, { scale: 1.2, y: 820 })] }),
  // Categorias
  'cat-maquiagem': studio({ zoom: 1.18, palette: 'blush', arch: { x: 600, width: 700, top: 220 }, items: [
    P('polish', { color: '#d2a395' }, { x: 360, scale: 0.78 }), P('lipstick', { color: '#a65a4e' }, { x: 600, scale: 1.0, shadow: 100 }),
    P('brush', {}, { x: 840, scale: 0.85, shadow: 80 }),
  ] }),
  'cat-skincare': studio({ zoom: 1.18, palette: 'sand', arch: { x: 600, width: 700, top: 200 }, items: [
    P('dropper', { glass: '#b97a43' }, { x: 380, scale: 0.9 }), P('jar', { body: '#ecd5cc', lid: 'gold', wide: 170 }, { x: 650, scale: 0.85, shadow: 190 }),
    P('tube', { body: '#f2ede7', cap: 'gold' }, { x: 900, scale: 0.75 }),
  ] }),
  'cat-perfumes': studio({ zoom: 1.18, palette: 'taupe', podium: { width: 760, height: 140 }, items: [
    P('perfume', { liquid: '#d39a5c', cap: 'black' }, { x: 470, scale: 0.85 }), P('perfumeRound', { liquid: '#e2b1a6', cap: 'gold' }, { x: 760, scale: 0.72 }),
  ] }),
  'cat-cabelos': studio({ zoom: 1.18, palette: 'linen', arch: { x: 600, width: 700, top: 180 }, items: [
    P('pump', { body: '#d9cbbf', cap: 'black' }, { x: 430, scale: 0.92 }), P('dropper', { glass: '#a8693a' }, { x: 700, scale: 0.85 }),
    P('jar', { body: '#e9e2da', lid: 'black', wide: 150 }, { x: 920, scale: 0.7, shadow: 170 }),
  ] }),
  'cat-acessorios': flatlay({ palette: 'sand', items: [
    P('sunglasses', {}, { rotate: -10, scale: 0.85, y: 520 }), P('comb', { tone: 'tortoise' }, { rotate: 8, scale: 0.85, y: 1040 }),
  ] }),
  'cat-bijuterias': flatlay({ palette: 'blush', items: [
    P('pearls', { metal: 'gold' }, { scale: 0.8, y: 560, x: 560 }), P('hoops', { metal: 'gold' }, { scale: 0.55, x: 400, y: 1110 }),
    P('ring', { metal: 'gold' }, { scale: 0.65, x: 870, y: 1120 }),
  ] }),
  // Página Sobre
  'sobre': studio({ zoom: 1.15, palette: 'rose', arch: { x: 600, width: 720, top: 160 }, podium: { width: 560, height: 150 }, items: [
    P('perfumeRound', { liquid: '#e2b1a6', cap: 'gold' }, { x: 470, scale: 0.72 }), P('dropper', { glass: '#b97a43' }, { x: 720, scale: 0.8 }),
  ] }),
}

/* Abertura em formato paisagem: espaço livre à esquerda para o texto */
SCENES['abertura'] = studio({
  w: 2400, h: 1500, palette: 'blush', floor: 0.72, zoom: 1.22,
  arch: { x: 1580, width: 900, top: 200 },
  podium: { x: 1580, width: 900, height: 170 },
  items: [
    P('perfume', { liquid: '#d39a5c', cap: 'black' }, { x: 1340, scale: 0.9 }),
    P('jar', { body: '#ecd5cc', lid: 'gold', wide: 170 }, { x: 1650, scale: 0.8, shadow: 190 }),
    P('lipstick', { color: '#a65a4e' }, { x: 1880, scale: 0.85, shadow: 100 }),
  ],
})

const only = process.argv.slice(2)
for (const [name, svg] of Object.entries(SCENES)) {
  if (only.length && !only.includes(name)) continue
  const file = resolve(OUT, `exemplo-${name}.webp`)
  const buf = await sharp(Buffer.from(svg)).webp({ quality: 80, effort: 5 }).toBuffer()
  writeFileSync(file, buf)
  console.log(`exemplo-${name}.webp  ${(buf.length / 1024).toFixed(0)} KB`)
}
