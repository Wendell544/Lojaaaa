/**
 * Segurança da sessão do painel:
 *  - saída automática depois de um tempo sem uso (aviso 1 minuto antes);
 *  - "Esqueci minha senha" na tela de login (login por e-mail e senha / DecapBridge);
 *  - tela para criar a nova senha quando a pessoa abre o link do e-mail.
 */

const ACTIVITY_KEY = 'painel:ultima-atividade'
const IDLE_FLAG = 'painel:saiu-por-inatividade'
const AUTH_KEYS = ['decap-cms-user', 'netlify-cms-user', 'gotrue.user']

const isLoggedIn = () => AUTH_KEYS.some((key) => window.localStorage.getItem(key))

function clearSession() {
  for (const key of AUTH_KEYS) window.localStorage.removeItem(key)
  const identity = (window as unknown as { netlifyIdentity?: { logout?: () => void } }).netlifyIdentity
  identity?.logout?.()
}

function toast(message: string, action?: { label: string; onClick: () => void }) {
  let el = document.getElementById('ss-toast')
  if (!el) {
    el = document.createElement('div')
    el.id = 'ss-toast'
    el.className = 'ss-toast'
    el.setAttribute('role', 'status')
    el.setAttribute('aria-live', 'polite')
    document.body.appendChild(el)
  }
  el.innerHTML = ''
  const text = document.createElement('span')
  text.textContent = message
  el.appendChild(text)
  if (action) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = action.label
    button.onclick = action.onClick
    el.appendChild(button)
  }
  el.hidden = false
  return el
}

function hideToast() {
  const el = document.getElementById('ss-toast')
  if (el) el.hidden = true
}

/** Sai do painel depois de `minutes` minutos sem mexer (vale para todas as abas abertas) */
export function setupIdleLogout(minutes = 30) {
  const limit = minutes * 60_000
  const warnAt = limit - 60_000
  const last = () => Number(window.localStorage.getItem(ACTIVITY_KEY) || 0)

  // Sessão antiga esquecida aberta: sai antes mesmo de abrir o painel
  if (isLoggedIn() && last() && Date.now() - last() > limit) {
    clearSession()
    window.sessionStorage.setItem(IDLE_FLAG, '1')
  }

  let lastWrite = 0
  const touch = () => {
    const now = Date.now()
    if (now - lastWrite < 5_000) return
    lastWrite = now
    window.localStorage.setItem(ACTIVITY_KEY, String(now))
  }
  touch()
  for (const event of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll']) {
    window.addEventListener(event, touch, { passive: true, capture: true })
  }

  if (window.sessionStorage.getItem(IDLE_FLAG)) {
    window.sessionStorage.removeItem(IDLE_FLAG)
    const el = toast(`Por segurança, você saiu do painel depois de ${minutes} minutos sem atividade. Entre novamente.`)
    window.setTimeout(() => (el.hidden = true), 12_000)
  }

  let warning = false
  window.setInterval(() => {
    if (!isLoggedIn()) {
      if (warning) hideToast()
      warning = false
      return
    }
    const idle = Date.now() - last()
    if (idle >= limit) {
      clearSession()
      window.sessionStorage.setItem(IDLE_FLAG, '1')
      window.location.reload()
    } else if (idle >= warnAt) {
      if (!warning) {
        warning = true
        toast('Você será desconectado em 1 minuto por inatividade.', {
          label: 'Continuar conectado',
          onClick: () => {
            lastWrite = 0
            touch()
            warning = false
            hideToast()
          },
        })
      }
    } else if (warning) {
      warning = false
      hideToast()
    }
  }, 5_000)
}

/* ---------------- Recuperação de senha (GoTrue / DecapBridge) ---------------- */

async function identityUrl(): Promise<string | null> {
  try {
    const text = await (await fetch('config.yml', { cache: 'no-store' })).text()
    const backend = text.match(/^backend:\s*\n((?:[ \t]+.*\n?)+)/m)?.[1] ?? ''
    const url = backend.match(/^\s*identity_url:\s*['"]?([^'"\s#]+)/m)?.[1]
    return url && !url.includes('SEU-ID') ? url.replace(/\/+$/, '') : null
  } catch {
    return null
  }
}

function modal(title: string, body: string) {
  document.getElementById('ss-modal')?.remove()
  const wrap = document.createElement('div')
  wrap.id = 'ss-modal'
  wrap.className = 'ss-modal'
  wrap.innerHTML = `
    <div class="ss-backdrop" data-close></div>
    <div class="ss-dialog" role="dialog" aria-modal="true" aria-labelledby="ss-title">
      <button type="button" class="ss-close" aria-label="Fechar" data-close>×</button>
      <h2 id="ss-title">${title}</h2>
      ${body}
    </div>`
  wrap.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).hasAttribute('data-close')) wrap.remove()
  })
  wrap.addEventListener('keydown', (e) => e.key === 'Escape' && wrap.remove())
  document.body.appendChild(wrap)
  wrap.querySelector<HTMLInputElement>('input')?.focus()
  return wrap
}

function setStatus(wrap: HTMLElement, message: string, ok = false) {
  const el = wrap.querySelector('.ss-status')!
  el.textContent = message
  el.classList.toggle('is-ok', ok)
}

function openForgot(identity: string | null) {
  if (!identity) {
    modal(
      'Esqueci minha senha',
      `<p class="ss-text">A recuperação de senha ainda não foi configurada neste painel. Peça a quem administra o site para enviar um novo convite para o seu e-mail.</p>`,
    )
    return
  }
  const wrap = modal(
    'Esqueci minha senha',
    `<p class="ss-text">Informe o e-mail usado no painel. Vamos enviar um link para você criar uma nova senha.</p>
     <form class="ss-form">
       <label for="ss-email">E-mail</label>
       <input id="ss-email" type="email" required autocomplete="email" />
       <button type="submit" class="ss-submit">Enviar link</button>
       <p class="ss-status" role="status" aria-live="polite"></p>
     </form>`,
  )
  wrap.querySelector('form')!.addEventListener('submit', async (event) => {
    event.preventDefault()
    const email = wrap.querySelector<HTMLInputElement>('#ss-email')!.value.trim()
    if (!email) return
    setStatus(wrap, 'Enviando…')
    try {
      const response = await fetch(`${identity}/recover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      if (!response.ok && response.status !== 404) throw new Error(String(response.status))
      setStatus(wrap, 'Pronto! Se o e-mail estiver cadastrado, você vai receber o link em alguns minutos. Confira também o spam.', true)
    } catch {
      setStatus(wrap, 'Não foi possível enviar agora. Tente novamente em alguns minutos.')
    }
  })
}

function openNewPassword(identity: string | null, type: 'recovery' | 'invite', token: string) {
  const title = type === 'invite' ? 'Crie sua senha de acesso' : 'Crie uma nova senha'
  const wrap = modal(
    title,
    `<form class="ss-form">
       <label for="ss-pass">Nova senha</label>
       <input id="ss-pass" type="password" required minlength="8" autocomplete="new-password" />
       <label for="ss-pass2">Repita a senha</label>
       <input id="ss-pass2" type="password" required minlength="8" autocomplete="new-password" />
       <button type="submit" class="ss-submit">Salvar senha</button>
       <p class="ss-status" role="status" aria-live="polite"></p>
     </form>`,
  )
  wrap.querySelector('form')!.addEventListener('submit', async (event) => {
    event.preventDefault()
    const password = wrap.querySelector<HTMLInputElement>('#ss-pass')!.value
    if (password.length < 8) return setStatus(wrap, 'Use pelo menos 8 caracteres.')
    if (password !== wrap.querySelector<HTMLInputElement>('#ss-pass2')!.value) return setStatus(wrap, 'As senhas não são iguais.')
    if (!identity) return setStatus(wrap, 'O login por e-mail ainda não foi configurado neste painel.')
    setStatus(wrap, 'Salvando…')
    try {
      const json = { 'Content-Type': 'application/json' }
      if (type === 'invite') {
        const r = await fetch(`${identity}/verify`, { method: 'POST', headers: json, body: JSON.stringify({ type: 'signup', token, password }) })
        if (!r.ok) throw new Error(String(r.status))
      } else {
        const r = await fetch(`${identity}/verify`, { method: 'POST', headers: json, body: JSON.stringify({ type: 'recovery', token }) })
        if (!r.ok) throw new Error(String(r.status))
        const { access_token } = (await r.json()) as { access_token: string }
        const u = await fetch(`${identity}/user`, {
          method: 'PUT',
          headers: { ...json, Authorization: `Bearer ${access_token}` },
          body: JSON.stringify({ password }),
        })
        if (!u.ok) throw new Error(String(u.status))
      }
      setStatus(wrap, 'Senha salva! Agora é só entrar com seu e-mail e a nova senha.', true)
      window.setTimeout(() => wrap.remove(), 4000)
    } catch {
      setStatus(wrap, 'O link expirou ou já foi usado. Peça um novo em “Esqueci minha senha”.')
    }
  })
}

/** Deve ser chamado ANTES de iniciar o Decap (lê os links de convite/recuperação da URL) */
export function setupPasswordRecovery() {
  const identityPromise = identityUrl()

  const match = window.location.hash.match(/(recovery_token|invite_token)=([^&]+)/)
  if (match) {
    const type = match[1] === 'invite_token' ? 'invite' : 'recovery'
    const token = decodeURIComponent(match[2])
    window.history.replaceState(null, '', `${window.location.pathname}#/`)
    void identityPromise.then((identity) => openNewPassword(identity, type, token))
  }

  // Adiciona "Esqueci minha senha" embaixo do formulário de login do Decap
  const inject = () => {
    const password = document.querySelector<HTMLInputElement>('input[type="password"]:not(.ss-form input)')
    if (!password || document.getElementById('ss-forgot')) return
    const form = password.closest('form') ?? password.parentElement
    if (!form) return
    const button = document.createElement('button')
    button.type = 'button'
    button.id = 'ss-forgot'
    button.className = 'ss-forgot'
    button.textContent = 'Esqueci minha senha'
    button.addEventListener('click', async () => openForgot(await identityPromise))
    form.insertAdjacentElement('afterend', button)
  }
  new MutationObserver(inject).observe(document.body, { childList: true, subtree: true })
}
