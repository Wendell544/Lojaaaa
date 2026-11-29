import { useMemo, useState } from 'react'
import type { SettingKey } from '../../data/rows'
import { friendlyError } from '../backend/types'
import { useData } from '../state'
import { useToast } from '../ui/feedback'
import { useUnsavedGuard } from './useUnsavedGuard'

/** Rascunho de um conjunto de textos (loja, página inicial, sobre, contato) com salvar e aviso de alterações */
export function useSettingDraft<T extends object>(key: SettingKey, defaults: T) {
  const { setting, saveSetting, rows } = useData()
  const toast = useToast()
  const stored = setting<T>(key)
  const initial = useMemo(() => ({ ...defaults, ...(stored ?? {}) }) as T, [stored]) // eslint-disable-line react-hooks/exhaustive-deps
  const [baseline, setBaseline] = useState(initial)
  const [draft, setDraft] = useState(initial)
  const [saving, setSaving] = useState(false)
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline)
  useUnsavedGuard(dirty)

  const save = async (prepare?: (value: T) => Promise<T> | T) => {
    setSaving(true)
    try {
      const value = prepare ? await prepare(draft) : draft
      await saveSetting(key, value as unknown as Record<string, unknown>)
      setBaseline(value)
      setDraft(value)
      toast.show({ type: 'success', text: 'Salvo! Já aparece no site.' })
      return true
    } catch (e) {
      toast.show({ type: 'error', text: friendlyError(e) })
      return false
    } finally {
      setSaving(false)
    }
  }

  /** Conteúdo com o rascunho aplicado, para a pré-visualização */
  const previewRows = () => (rows ? { ...rows, settings: [...rows.settings.filter((s) => s.key !== key), { key, value: draft as unknown as Record<string, unknown> }] } : null)

  return { draft, setDraft, dirty, saving, save, previewRows }
}

/** Atualiza um campo dentro de um objeto aninhado: patch(draft, ['hero', 'title'], 'Novo') */
export function setIn<T>(obj: T, path: (string | number)[], value: unknown): T {
  if (!path.length) return value as T
  const [head, ...rest] = path
  const current = (obj ?? {}) as Record<string | number, unknown>
  const copy: Record<string | number, unknown> = Array.isArray(current) ? ([...current] as unknown as Record<number, unknown>) : { ...current }
  copy[head] = setIn(current[head], rest, value)
  return copy as T
}
