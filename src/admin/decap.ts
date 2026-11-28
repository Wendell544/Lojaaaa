/** Tipos mínimos do Decap CMS usados pelas extensões do painel */

export const PUBLIC_FOLDER = 'uploads' // igual a public_folder no config.yml (sem barra no início)

export interface ImmutableLike {
  get?: (key: string) => unknown
  getIn?: (path: (string | number)[]) => unknown
  toJS?: () => unknown
}

export interface CmsWidgetProps {
  value: unknown
  field: ImmutableLike & { get: (key: string) => unknown }
  forID: string
  classNameWrapper?: string
  onChange: (value: unknown) => void
  onPersistMedia: (file: File, opts: { field: unknown }) => Promise<unknown>
  onOpenMediaLibrary: (opts: Record<string, unknown>) => void
  onRemoveInsertedMedia: (id: string) => void
  mediaPaths?: { get?: (id: string) => unknown }
  getAsset: (path: string, field?: unknown) => { toString(): string } | undefined
}

export interface PreviewProps {
  entry: ImmutableLike
  widgetFor: (name: string) => unknown
  getAsset: (path: string) => { toString(): string } | undefined
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface DecapGlobals {
  CMS: any
  h: (...args: any[]) => any
  createClass: (spec: Record<string, any>) => any
}

export function decapGlobals(): DecapGlobals {
  const w = window as unknown as DecapGlobals
  return { CMS: w.CMS, h: w.h, createClass: w.createClass }
}

/** Converte valores Immutable (usados pelo Decap) em objetos comuns */
export function toJS<T = unknown>(value: unknown): T {
  if (value && typeof value === 'object' && typeof (value as ImmutableLike).toJS === 'function') {
    return (value as ImmutableLike).toJS!() as T
  }
  return value as T
}
