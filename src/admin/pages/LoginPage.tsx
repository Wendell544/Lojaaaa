import { useState } from 'react'
import { friendlyError } from '../backend/types'
import { siteUrl, useAuth, useBackend } from '../state'
import { useToast } from '../ui/feedback'

type View = 'login' | 'forgot' | 'sent'

function Shell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f1ed] px-4 py-10">
      <div className="w-full max-w-sm">
        <p className="mb-8 text-center font-serif text-3xl uppercase tracking-[0.3em]">Painel</p>
        <div className="a-card">
          <h1 className="font-serif text-[1.9rem] leading-tight">{title}</h1>
          {subtitle ? <p className="mt-2 text-[0.9rem] text-stone-ink">{subtitle}</p> : null}
          <div className="mt-6">{children}</div>
        </div>
        <p className="mt-6 text-center">
          <a href={siteUrl()} className="text-[0.85rem] text-stone-ink underline underline-offset-2">
            ← Voltar ao site
          </a>
        </p>
      </div>
    </main>
  )
}

export function LoginPage() {
  const backend = useBackend()
  const { notice, setNotice } = useAuth()
  const [view, setView] = useState<View>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const login = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await backend.signIn(email, password)
      setNotice('')
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  const forgot = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await backend.sendPasswordReset(email)
      setView('sent')
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  if (view === 'sent') {
    return (
      <Shell title="Confira seu e-mail" subtitle={`Se ${email} estiver cadastrado, você vai receber um link para criar uma nova senha. Veja também a caixa de spam.`}>
        <button type="button" className="a-btn a-btn-ghost w-full" onClick={() => setView('login')}>
          Voltar para o login
        </button>
      </Shell>
    )
  }

  if (view === 'forgot') {
    return (
      <Shell title="Esqueci minha senha" subtitle="Digite o e-mail do painel. Vamos enviar um link para você criar uma nova senha.">
        <form onSubmit={forgot} className="space-y-4">
          <div>
            <label htmlFor="rec-email" className="a-label">
              E-mail
            </label>
            <input id="rec-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="a-input" autoFocus />
          </div>
          {backend.mode === 'demo' ? <p className="a-hint">No modo demonstração não há envio de e-mail: a senha é sempre “demo”.</p> : null}
          {error ? (
            <p role="alert" className="text-[0.88rem] text-[#9b2c22]">
              {error}
            </p>
          ) : null}
          <button type="submit" className="a-btn a-btn-primary w-full" disabled={busy}>
            {busy ? 'Enviando…' : 'Enviar link'}
          </button>
          <button type="button" className="a-btn w-full" onClick={() => setView('login')}>
            Voltar
          </button>
        </form>
      </Shell>
    )
  }

  return (
    <Shell title="Entrar" subtitle={backend.mode === 'demo' ? 'Modo demonstração: use qualquer e-mail e a senha “demo”.' : 'Use o e-mail e a senha do painel da loja.'}>
      {notice ? (
        <p role="status" className="mb-4 rounded-md bg-blush px-3 py-2 text-[0.85rem]">
          {notice}
        </p>
      ) : null}
      <form onSubmit={login} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="a-label">
            E-mail
          </label>
          <input id="login-email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="a-input" autoFocus />
        </div>
        <div>
          <label htmlFor="login-senha" className="a-label">
            Senha
          </label>
          <input id="login-senha" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="a-input" />
        </div>
        {error ? (
          <p role="alert" className="text-[0.88rem] text-[#9b2c22]">
            {error}
          </p>
        ) : null}
        <button type="submit" className="a-btn a-btn-primary w-full" disabled={busy}>
          {busy ? 'Entrando…' : 'Entrar'}
        </button>
        <button
          type="button"
          className="w-full py-2 text-[0.88rem] underline underline-offset-2"
          onClick={() => {
            setError('')
            setView('forgot')
          }}
        >
          Esqueci minha senha
        </button>
      </form>
    </Shell>
  )
}

/** Tela aberta pelo link do e-mail de recuperação */
export function NewPasswordPage() {
  const backend = useBackend()
  const { finishRecovery } = useAuth()
  const toast = useToast()
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password.length < 8) return setError('Use pelo menos 8 caracteres.')
    if (password !== repeat) return setError('As senhas não são iguais.')
    setBusy(true)
    setError('')
    try {
      await backend.updatePassword(password)
      toast.show({ type: 'success', text: 'Senha alterada! Você já está conectado.' })
      window.history.replaceState(null, '', window.location.pathname + '#/')
      finishRecovery()
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell title="Crie uma nova senha" subtitle="Escolha uma senha com pelo menos 8 caracteres.">
      <form onSubmit={save} className="space-y-4">
        <div>
          <label htmlFor="nova-senha" className="a-label">
            Nova senha
          </label>
          <input id="nova-senha" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="a-input" autoFocus />
        </div>
        <div>
          <label htmlFor="nova-senha-2" className="a-label">
            Repita a senha
          </label>
          <input id="nova-senha-2" type="password" required minLength={8} autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} className="a-input" />
        </div>
        {error ? (
          <p role="alert" className="text-[0.88rem] text-[#9b2c22]">
            {error}
          </p>
        ) : null}
        <button type="submit" className="a-btn a-btn-primary w-full" disabled={busy}>
          {busy ? 'Salvando…' : 'Salvar nova senha'}
        </button>
      </form>
    </Shell>
  )
}
