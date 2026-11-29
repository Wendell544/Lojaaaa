import { useId, useState } from 'react'
import type { ImageAsset, Photo } from '../../data/types'
import { cx } from '../../lib/cx'
import { friendlyError } from '../backend/types'
import { type ImageRecipe, isImageFile, uploadImage } from '../lib/image'
import { useBackend } from '../state'
import { useToast } from './feedback'
import { Sortable } from './Sortable'

function DropArea({
  multiple,
  busy,
  onFiles,
  label,
  note,
}: {
  multiple?: boolean
  busy: string
  onFiles: (files: File[]) => void
  label: string
  note: string
}) {
  const id = useId()
  const [over, setOver] = useState(false)
  return (
    <div
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault()
          setOver(true)
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        if (e.dataTransfer.files.length) onFiles(Array.from(e.dataTransfer.files))
      }}
      className={cx('rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors', over ? 'border-ink bg-sand' : 'border-line bg-ivory')}
    >
      {busy ? (
        <p className="text-[0.92rem] font-medium" role="status">
          <span className="mr-2 inline-block h-3 w-3 animate-spin rounded-full border-2 border-ink border-t-transparent align-middle" />
          {busy}
        </p>
      ) : (
        <>
          <label htmlFor={id} className="a-btn a-btn-primary cursor-pointer">
            {label}
          </label>
          <input
            id={id}
            type="file"
            accept="image/*"
            multiple={multiple}
            className="sr-only"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? [])
              e.target.value = ''
              if (files.length) onFiles(files)
            }}
          />
          <p className="mt-3 text-[0.8rem] text-stone-ink">{note}</p>
        </>
      )}
    </div>
  )
}

/** Uma foto (abertura, categoria, logo...) */
export function ImageField({
  label,
  hint,
  value,
  onChange,
  recipe,
  ratio,
}: {
  label: string
  hint?: string
  value: ImageAsset | null | undefined
  onChange: (asset: ImageAsset | null) => void
  recipe: ImageRecipe
  /** proporção da miniatura, ex.: "4/5" */
  ratio?: string
}) {
  const backend = useBackend()
  const toast = useToast()
  const [busy, setBusy] = useState('')
  const upload = async (files: File[]) => {
    const file = files.find(isImageFile)
    if (!file) return toast.show({ type: 'error', text: 'Escolha uma foto (JPG, PNG ou WebP).' })
    setBusy('Tratando e enviando a foto…')
    try {
      onChange(await uploadImage(backend, file, recipe))
    } catch (e) {
      toast.show({ type: 'error', text: friendlyError(e) })
    } finally {
      setBusy('')
    }
  }
  return (
    <div>
      <p className="a-label">{label}</p>
      {value?.src && !busy ? (
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-36 overflow-hidden rounded-md border border-line" style={{ aspectRatio: ratio ?? `${value.width}/${value.height}`, background: value.color }}>
            <img src={value.src} alt="" className="h-full w-full object-cover" />
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="a-btn a-btn-ghost cursor-pointer">
              Trocar foto
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? [])
                  e.target.value = ''
                  if (files.length) void upload(files)
                }}
              />
            </label>
            <button type="button" className="a-btn a-btn-danger" onClick={() => onChange(null)}>
              Remover
            </button>
          </div>
        </div>
      ) : (
        <DropArea busy={busy} onFiles={(f) => void upload(f)} label="Enviar foto" note="Arraste a foto para cá ou toque no botão." />
      )}
      {hint ? <p className="a-hint">{hint}</p> : null}
    </div>
  )
}

/** Várias fotos do produto: enviar várias de uma vez, arrastar para reordenar, escolher a capa */
export function GalleryField({ value, onChange, recipe }: { value: Photo[]; onChange: (photos: Photo[]) => void; recipe: ImageRecipe }) {
  const backend = useBackend()
  const toast = useToast()
  const [busy, setBusy] = useState('')
  const photos = value.filter((p) => p.src)

  const upload = async (files: File[]) => {
    const images = files.filter(isImageFile)
    if (images.length < files.length) toast.show({ type: 'info', text: `${files.length - images.length} arquivo(s) ignorado(s): envie só fotos.` })
    let current = photos
    for (const [i, file] of images.entries()) {
      setBusy(`Enviando foto ${i + 1} de ${images.length}…`)
      try {
        const asset = await uploadImage(backend, file, recipe)
        current = [...current, { src: asset, alt: '' }]
        onChange(current)
      } catch (e) {
        toast.show({ type: 'error', text: `“${file.name}”: ${friendlyError(e)}` })
      }
    }
    setBusy('')
  }

  return (
    <div className="space-y-4">
      {photos.length ? (
        <Sortable
          items={photos}
          getKey={(p) => p.src!.src}
          onChange={onChange}
          itemLabel={(p) => p.alt || 'foto'}
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
          itemClassName="rounded-lg border border-line bg-white p-2"
          render={(photo, handle, index) => (
            <div className="flex h-full flex-col gap-2">
              <div className="relative overflow-hidden rounded-md" style={{ aspectRatio: '4/5', background: photo.src!.color }}>
                <img src={photo.src!.src} alt="" className="h-full w-full object-cover" draggable={false} />
                {index === 0 ? <span className="absolute left-2 top-2 rounded bg-ink px-2 py-1 text-[0.65rem] font-medium uppercase tracking-wider text-ivory">Capa</span> : null}
              </div>
              <div className="flex items-center gap-1">
                {handle}
                {index === 0 ? (
                  <span className="flex-1 text-[0.78rem] text-stone-ink">Foto de capa</span>
                ) : (
                  <button
                    type="button"
                    className="min-h-11 flex-1 text-left text-[0.8rem] font-medium underline underline-offset-2"
                    onClick={() => onChange([photo, ...photos.filter((p) => p !== photo)])}
                  >
                    Usar como capa
                  </button>
                )}
                <button
                  type="button"
                  aria-label={`Remover foto ${index + 1}`}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-md text-[#9b2c22] hover:bg-[#fbeeec]"
                  onClick={() => onChange(photos.filter((p) => p !== photo))}
                >
                  ✕
                </button>
              </div>
              <input
                aria-label={`Descrição da foto ${index + 1}`}
                placeholder="Descrição (opcional)"
                value={photo.alt ?? ''}
                onChange={(e) => onChange(photos.map((p) => (p === photo ? { ...p, alt: e.target.value } : p)))}
                className="a-input min-h-10 text-[0.82rem]"
              />
            </div>
          )}
        />
      ) : null}
      <DropArea
        multiple
        busy={busy}
        onFiles={(f) => void upload(f)}
        label={photos.length ? 'Adicionar mais fotos' : 'Escolher fotos'}
        note="Pode escolher várias de uma vez. As fotos são recortadas em 4:5 e compactadas automaticamente. Arraste pela alça para mudar a ordem: a primeira é a capa."
      />
    </div>
  )
}
