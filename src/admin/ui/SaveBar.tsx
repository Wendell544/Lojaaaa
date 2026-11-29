/** Barra fixa no rodapé com "Visualizar" e "Salvar" */
export function SaveBar({ dirty, saving, onSave, onPreview }: { dirty: boolean; saving: boolean; onSave: () => void; onPreview?: () => void }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:left-64">
      <div className="mx-auto flex max-w-5xl items-center justify-end gap-2">
        {dirty ? <span className="mr-auto rounded-full bg-blush px-3 py-1 text-[0.78rem]">Alterações não salvas</span> : null}
        {onPreview ? (
          <button type="button" className="a-btn a-btn-ghost" onClick={onPreview}>
            Visualizar
          </button>
        ) : null}
        <button type="button" className="a-btn a-btn-primary min-w-32" onClick={onSave} disabled={saving || !dirty}>
          {saving ? 'Salvando…' : dirty ? 'Salvar' : 'Salvo'}
        </button>
      </div>
    </div>
  )
}
