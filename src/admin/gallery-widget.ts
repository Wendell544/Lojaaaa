/**
 * Campo "galeria" do painel (usado em Produtos → Fotos):
 *  - envia várias fotos de uma vez (botão ou arrastando arquivos para a área);
 *  - reordena arrastando (computador) ou pelas setas (celular e teclado);
 *  - "Usar como capa" leva a foto para a primeira posição;
 *  - recorte 4:5 e compactação WebP acontecem no envio (media_processing do config.yml).
 */
import { PUBLIC_FOLDER, type CmsWidgetProps, type DecapGlobals, toJS } from './decap'

export interface GalleryItem {
  src: string
  alt?: string
}

const ACCEPT = 'image/jpeg,image/png,image/webp'
const TRANSFORMABLE = new Set(['image/jpeg', 'image/png', 'image/webp'])

function safeName(file: File, index: number) {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
  const base =
    file.name
      .replace(/\.[^.]+$/, '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'foto'
  const stamp = Date.now().toString(36)
  return `${base}-${stamp}${index}.${ext === 'jpeg' ? 'jpg' : ext}`
}

/** Nome final depois da conversão para WebP feita pelo Decap */
function finalPath(file: File, name: string, field: CmsWidgetProps['field']) {
  const processing = toJS<{ enabled?: boolean; format?: { enabled?: boolean; default?: string } }>(field.get('media_processing'))
  const toWebp = processing?.enabled !== false && processing?.format?.enabled && TRANSFORMABLE.has(file.type)
  const fileName = toWebp ? name.replace(/\.[^.]+$/, `.${processing!.format!.default === 'jpeg' ? 'jpg' : 'webp'}`) : name
  return `${PUBLIC_FOLDER}/${fileName}`
}

export function registerGalleryWidget({ CMS, h, createClass }: DecapGlobals) {
  const Control = createClass({
    getInitialState() {
      return { uploading: 0, error: '', dragFrom: null as number | null, dragOver: null as number | null, hoverDrop: false }
    },

    items(): GalleryItem[] {
      const value = toJS<GalleryItem[] | null>((this.props as CmsWidgetProps).value)
      return Array.isArray(value) ? value.filter((v) => v && v.src) : []
    },

    commit(next: GalleryItem[]) {
      ;(this.props as CmsWidgetProps).onChange(next.map((i) => ({ src: i.src, alt: i.alt ?? '' })))
    },

    componentDidMount() {
      this.retryLoading()
    },

    componentWillUnmount() {
      window.clearTimeout(this.retryTimer)
    },

    /** Enquanto o Decap busca as fotos no repositório, redesenha até elas chegarem */
    retryLoading() {
      if (!this.pendingAssets || (this.retries ?? 0) > 75) return
      window.clearTimeout(this.retryTimer)
      this.retryTimer = window.setTimeout(() => {
        this.retries = (this.retries ?? 0) + 1
        this.forceUpdate()
      }, 400)
    },

    componentDidUpdate() {
      this.retryLoading()
      // Foto escolhida pela biblioteca de mídia do Decap
      const props = this.props as CmsWidgetProps
      const picked = props.mediaPaths?.get?.(props.forID)
      if (picked) {
        props.onRemoveInsertedMedia(props.forID)
        const paths = (Array.isArray(picked) ? picked : toJS<string[] | string>(picked)) as string[] | string
        const list = (Array.isArray(paths) ? paths : [paths]).filter(Boolean)
        this.commit([...this.items(), ...list.map((src) => ({ src, alt: '' }))])
      }
    },

    async upload(fileList: FileList | File[]) {
      const props = this.props as CmsWidgetProps
      const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'))
      const rejected = Array.from(fileList).length - files.length
      if (!files.length) {
        this.setState({ error: 'Envie fotos em JPG, PNG ou WebP.' })
        return
      }
      this.setState({ uploading: files.length, error: rejected ? `${rejected} arquivo(s) ignorado(s): use JPG, PNG ou WebP.` : '' })
      const before = this.items()
      let added: GalleryItem[] = []
      for (const [index, original] of files.entries()) {
        try {
          const name = safeName(original, index)
          const file = new File([original], name, { type: original.type, lastModified: original.lastModified })
          await props.onPersistMedia(file, { field: props.field })
          added = [...added, { src: finalPath(file, name, props.field), alt: '' }]
          this.commit([...before, ...added])
        } catch (error) {
          console.error(error)
          this.setState({ error: `Não foi possível enviar “${original.name}”. Tente de novo.` })
        } finally {
          this.setState((s: { uploading: number }) => ({ uploading: Math.max(0, s.uploading - 1) }))
        }
      }
    },

    move(from: number, to: number) {
      const list = this.items()
      if (to < 0 || to >= list.length || from === to) return
      const [item] = list.splice(from, 1)
      list.splice(to, 0, item)
      this.commit(list)
    },

    remove(index: number) {
      const list = this.items()
      if (!window.confirm('Remover esta foto do produto?')) return
      list.splice(index, 1)
      this.commit(list)
    },

    setAlt(index: number, alt: string) {
      const list = this.items()
      list[index] = { ...list[index], alt }
      this.commit(list)
    },

    render() {
      const props = this.props as CmsWidgetProps
      const state = this.state as { uploading: number; error: string; dragFrom: number | null; dragOver: number | null; hoverDrop: boolean }
      const items: GalleryItem[] = this.items()
      const inputId = `${props.forID}-arquivos`

      const onDropFiles = (e: DragEvent) => {
        e.preventDefault()
        this.setState({ hoverDrop: false })
        if (e.dataTransfer?.files?.length) this.upload(e.dataTransfer.files)
      }

      const dropzone = h(
        'div',
        {
          className: `lg-drop${state.hoverDrop ? ' is-over' : ''}`,
          onDragOver: (e: DragEvent) => {
            if (e.dataTransfer?.types?.includes('Files')) {
              e.preventDefault()
              if (!state.hoverDrop) this.setState({ hoverDrop: true })
            }
          },
          onDragLeave: () => this.setState({ hoverDrop: false }),
          onDrop: onDropFiles,
        },
        h('p', { className: 'lg-drop-title' }, state.uploading ? `Enviando ${state.uploading} foto(s)…` : 'Arraste as fotos para cá'),
        h('p', { className: 'lg-drop-hint' }, 'ou'),
        h(
          'div',
          { className: 'lg-drop-actions' },
          h(
            'label',
            { htmlFor: inputId, className: 'lg-btn lg-btn-dark' },
            'Escolher fotos',
            h('input', {
              id: inputId,
              type: 'file',
              accept: ACCEPT,
              multiple: true,
              className: 'lg-sr',
              disabled: state.uploading > 0,
              onChange: (e: Event) => {
                const input = e.target as HTMLInputElement
                if (input.files?.length) this.upload(input.files)
                input.value = ''
              },
            }),
          ),
          h(
            'button',
            { type: 'button', className: 'lg-btn', onClick: () => props.onOpenMediaLibrary({ controlID: props.forID, forImage: true, allowMultiple: false, field: props.field }) },
            'Da biblioteca',
          ),
        ),
        h('p', { className: 'lg-drop-hint' }, 'JPG, PNG ou WebP · recorte 4:5 e compactação automáticos'),
      )

      this.pendingAssets = false
      const grid = items.length
        ? h(
            'ol',
            { className: 'lg-grid', 'aria-label': 'Fotos do produto' },
            items.map((item, index) => {
              const asset = props.getAsset(item.src, props.field) as { path?: string; toString(): string } | undefined
              // "empty.svg" = foto ainda carregando
              const loading = !asset || asset.path === 'empty.svg'
              if (loading) this.pendingAssets = true
              const url = loading ? '' : String(asset!.toString())
              return h(
                'li',
                {
                  key: `${item.src}-${index}`,
                  className: `lg-item${state.dragOver === index ? ' is-target' : ''}${state.dragFrom === index ? ' is-dragging' : ''}`,
                  draggable: true,
                  onDragStart: (e: DragEvent) => {
                    e.dataTransfer?.setData('text/plain', String(index))
                    this.setState({ dragFrom: index })
                  },
                  onDragOver: (e: DragEvent) => {
                    if (state.dragFrom === null) return
                    e.preventDefault()
                    if (state.dragOver !== index) this.setState({ dragOver: index })
                  },
                  onDrop: (e: DragEvent) => {
                    if (state.dragFrom === null) return
                    e.preventDefault()
                    this.move(state.dragFrom, index)
                    this.setState({ dragFrom: null, dragOver: null })
                  },
                  onDragEnd: () => this.setState({ dragFrom: null, dragOver: null }),
                },
                h(
                  'div',
                  { className: 'lg-thumb' },
                  url ? h('img', { src: url, alt: item.alt || `Foto ${index + 1}`, draggable: false }) : h('span', { className: 'lg-loading' }, 'Carregando…'),
                  index === 0 ? h('span', { className: 'lg-cover' }, 'Capa') : null,
                ),
                h(
                  'div',
                  { className: 'lg-tools' },
                  h('button', { type: 'button', className: 'lg-icon', title: 'Mover para a esquerda', 'aria-label': `Mover foto ${index + 1} para a esquerda`, disabled: index === 0, onClick: () => this.move(index, index - 1) }, '←'),
                  h('button', { type: 'button', className: 'lg-icon', title: 'Mover para a direita', 'aria-label': `Mover foto ${index + 1} para a direita`, disabled: index === items.length - 1, onClick: () => this.move(index, index + 1) }, '→'),
                  index === 0
                    ? h('span', { className: 'lg-tag' }, 'Capa')
                    : h('button', { type: 'button', className: 'lg-link', onClick: () => this.move(index, 0) }, 'Usar como capa'),
                  h('button', { type: 'button', className: 'lg-icon lg-danger', title: 'Remover', 'aria-label': `Remover foto ${index + 1}`, onClick: () => this.remove(index) }, '✕'),
                ),
                h('input', {
                  type: 'text',
                  className: 'lg-alt',
                  placeholder: 'Descrição da foto (opcional)',
                  'aria-label': `Descrição da foto ${index + 1}`,
                  value: item.alt ?? '',
                  onChange: (e: Event) => this.setAlt(index, (e.target as HTMLInputElement).value),
                }),
              )
            }),
          )
        : null

      return h(
        'div',
        { className: `lg-gallery ${props.classNameWrapper ?? ''}`, id: props.forID },
        grid,
        dropzone,
        state.error ? h('p', { className: 'lg-error', role: 'alert' }, state.error) : null,
      )
    },
  })

  const Preview = createClass({
    render() {
      const props = this.props as { value: unknown; getAsset: CmsWidgetProps['getAsset']; field: CmsWidgetProps['field'] }
      const items = (toJS<GalleryItem[] | null>(props.value) ?? []) as GalleryItem[]
      return h(
        'div',
        { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
        items.map((item, i) => h('img', { key: i, src: String(props.getAsset(item.src, props.field)), alt: item.alt ?? '', style: { width: '80px', aspectRatio: '4/5', objectFit: 'cover' } })),
      )
    },
  })

  CMS.registerWidget('galeria', Control, Preview)
}
