/** Enquanto busca os dados mais recentes (ex.: produto cadastrado depois da última publicação) */
export function PageLoading() {
  return (
    <section className="container-site flex min-h-[70vh] items-center justify-center pt-24" aria-busy="true" aria-live="polite">
      <span className="eyebrow animate-pulse text-stone-ink">Carregando…</span>
    </section>
  )
}
