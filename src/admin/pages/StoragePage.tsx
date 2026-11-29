import { useState } from 'react'
import { SUPABASE_BUCKET, SUPABASE_URL } from '../../config'
import { classifyFiles, formatBytes, type StoredFile, storagePathsIn } from '../../data/storage'
import { friendlyError } from '../backend/types'
import { siteUrl, useBackend } from '../state'
import { useConfirm, useToast } from '../ui/feedback'

interface Scan {
  all: StoredFile[]
  inUse: StoredFile[]
  recent: StoredFile[]
  unused: StoredFile[]
  publishedChecked: boolean
}

const total = (files: StoredFile[]) => files.reduce((sum, f) => sum + f.size, 0)

/** Cada foto enviada vira 2 ou 3 arquivos (tamanhos diferentes): agrupa por foto */
function groupPhotos(files: StoredFile[]) {
  const groups = new Map<string, StoredFile[]>()
  for (const file of files) {
    const key = file.path.replace(/-\d+\.(webp|jpe?g|png|avif)$/i, '')
    groups.set(key, [...(groups.get(key) ?? []), file])
  }
  return [...groups.values()].map((list) => list.sort((a, b) => a.size - b.size))
}

const publicUrl = (path: string) =>
  `${SUPABASE_URL.trim().replace(/\/+$/, '')}/storage/v1/object/public/${SUPABASE_BUCKET}/${path.split('/').map(encodeURIComponent).join('/')}`

/** Fotos usadas pela versão publicada do site (o HTML pode estar alguns minutos atrás do painel) */
async function publishedPaths(): Promise<string[] | null> {
  try {
    const response = await fetch(`${siteUrl()}fotos-em-uso.json?agora=${Date.now()}`, { cache: 'no-store' })
    if (!response.ok) return null
    const data = (await response.json()) as { paths?: string[] }
    return Array.isArray(data.paths) ? data.paths : null
  } catch {
    return null
  }
}

const plural = (n: number, one: string, many: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`

export function StoragePage() {
  const backend = useBackend()
  const toast = useToast()
  const confirm = useConfirm()
  const [scan, setScan] = useState<Scan | null>(null)
  const [busy, setBusy] = useState('')

  if (!backend.listFiles || !backend.removeFiles) {
    return (
      <div className="a-page">
        <h1 className="a-title">Fotos guardadas</h1>
        <p className="a-card mt-6 text-[0.92rem] text-stone-ink">
          No modo demonstração as fotos ficam só neste navegador. A limpeza de fotos funciona quando o painel está conectado ao Supabase.
        </p>
      </div>
    )
  }

  /** Fotos em uso agora: no banco (inclusive produtos escondidos) e no site publicado */
  const usedNow = async () => {
    const [rows, published] = await Promise.all([backend.loadAll(), publishedPaths()])
    const used = storagePathsIn(rows, SUPABASE_BUCKET)
    for (const path of published ?? []) used.add(path)
    return { used, publishedChecked: published !== null }
  }

  const analyze = async () => {
    setBusy('Procurando fotos…')
    try {
      const [{ used, publishedChecked }, files] = await Promise.all([usedNow(), backend.listFiles!()])
      setScan({ all: files, ...classifyFiles(files, used), publishedChecked })
    } catch (error) {
      toast.show({ type: 'error', text: friendlyError(error) })
    } finally {
      setBusy('')
    }
  }

  const clean = async () => {
    if (!scan?.unused.length) return
    const photos = groupPhotos(scan.unused).length
    const ok = await confirm({
      title: `Apagar ${plural(photos, 'foto sem uso', 'fotos sem uso')}?`,
      message: `Elas não aparecem em nenhum produto, categoria ou página do site. Vai liberar ${formatBytes(total(scan.unused))}. Não dá para desfazer.`,
      confirmLabel: 'Apagar fotos',
      danger: true,
    })
    if (!ok) return
    setBusy('Conferindo…')
    try {
      // Confere de novo na hora: alguém pode ter usado uma dessas fotos nesse meio tempo
      const { used } = await usedNow()
      const doomed = scan.unused.filter((f) => !used.has(f.path))
      await backend.removeFiles!(
        doomed.map((f) => f.path),
        (done, count) => setBusy(`Apagando ${done} de ${count}…`),
      )
      toast.show({
        type: 'success',
        text: `Pronto! ${plural(groupPhotos(doomed).length, 'foto apagada', 'fotos apagadas')} · ${formatBytes(total(doomed))} liberados.`,
      })
      setBusy('')
      await analyze()
    } catch (error) {
      toast.show({ type: 'error', text: friendlyError(error) })
      setBusy('')
    }
  }

  const stat = (label: string, files: StoredFile[], hint: string) => (
    <div className="a-card flex flex-col gap-1">
      <span className="font-serif text-5xl leading-none">{groupPhotos(files).length.toLocaleString('pt-BR')}</span>
      <span className="mt-2 font-medium">{label}</span>
      <span className="text-[0.78rem] text-stone-ink">
        {formatBytes(total(files))} · {hint}
      </span>
    </div>
  )

  const unusedPhotos = scan ? groupPhotos(scan.unused) : []

  return (
    <div className="a-page">
      <header className="mb-8">
        <p className="eyebrow text-stone-ink">Espaço no Supabase</p>
        <h1 className="a-title mt-2">Fotos guardadas</h1>
        <p className="mt-2 max-w-2xl text-[0.92rem] text-stone-ink">
          Quando você troca ou remove uma foto, a antiga continua guardada. Aqui você apaga as que não aparecem mais no site, para
          não ocupar espaço à toa.
        </p>
      </header>

      {!scan ? (
        <section className="a-card">
          <p className="text-[0.92rem] text-stone-ink">A busca confere todos os produtos (inclusive os escondidos), categorias e páginas.</p>
          <button type="button" className="a-btn a-btn-primary mt-4" onClick={() => void analyze()} disabled={!!busy}>
            {busy || 'Procurar fotos sem uso'}
          </button>
        </section>
      ) : (
        <>
          <section aria-label="Resumo" className="mb-6 grid gap-3 sm:grid-cols-3">
            {stat('Fotos guardadas', scan.all, 'tudo o que está no Supabase')}
            {stat('Em uso no site', scan.inUse, 'produtos, categorias e páginas')}
            {stat('Sem uso', scan.unused, 'podem ser apagadas')}
          </section>

          <section className="a-card" aria-live="polite">
            {unusedPhotos.length ? (
              <>
                <h2 className="font-serif text-2xl">{plural(unusedPhotos.length, 'foto pode ser apagada', 'fotos podem ser apagadas')}</h2>
                <p className="mt-1 text-[0.9rem] text-stone-ink">
                  Fotos antigas que foram trocadas ou removidas. Apagar libera {formatBytes(total(scan.unused))}.
                </p>
                <ul className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8" aria-label="Fotos sem uso">
                  {unusedPhotos.slice(0, 16).map((files) => (
                    <li key={files[0].path} className="aspect-square overflow-hidden rounded-md border border-line bg-sand">
                      {/\.(webp|jpe?g|png|avif|gif)$/i.test(files[0].path) ? (
                        <img src={publicUrl(files[0].path)} alt="" loading="lazy" className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full items-center justify-center p-1 text-center text-[0.65rem] text-stone-ink">arquivo</span>
                      )}
                    </li>
                  ))}
                  {unusedPhotos.length > 16 ? (
                    <li className="flex aspect-square items-center justify-center rounded-md border border-line text-[0.85rem] text-stone-ink">
                      +{unusedPhotos.length - 16}
                    </li>
                  ) : null}
                </ul>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button type="button" className="a-btn a-btn-danger-solid" onClick={() => void clean()} disabled={!!busy}>
                    {busy || `Apagar ${plural(unusedPhotos.length, 'foto sem uso', 'fotos sem uso')}`}
                  </button>
                  <button type="button" className="a-btn a-btn-ghost" onClick={() => void analyze()} disabled={!!busy}>
                    Procurar de novo
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="font-serif text-2xl">Tudo limpo!</h2>
                <p className="mt-1 text-[0.9rem] text-stone-ink">Nenhuma foto sem uso. Todas as fotos guardadas aparecem no site.</p>
                <button type="button" className="a-btn a-btn-ghost mt-4" onClick={() => void analyze()} disabled={!!busy}>
                  {busy || 'Procurar de novo'}
                </button>
              </>
            )}
            {scan.recent.length ? (
              <p className="a-hint mt-4">
                {plural(groupPhotos(scan.recent).length, 'foto enviada', 'fotos enviadas')} na última hora{' '}
                {scan.recent.length === 1 ? 'fica guardada' : 'ficam guardadas'} por segurança (pode ser de um produto que ainda está sendo cadastrado).
              </p>
            ) : null}
            {!scan.publishedChecked ? (
              <p className="a-hint mt-2">Não foi possível conferir o site publicado agora; foram consideradas só as fotos do painel.</p>
            ) : null}
          </section>
        </>
      )}
    </div>
  )
}
