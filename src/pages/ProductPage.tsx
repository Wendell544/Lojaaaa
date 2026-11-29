import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { Icon } from '../components/Icon'
import { Price } from '../components/Price'
import { ProductGrid } from '../components/ProductGrid'
import { Accordion } from '../components/product/Accordion'
import { ProductGallery } from '../components/product/ProductGallery'
import { ShareButton } from '../components/product/ShareButton'
import { VariantPicker } from '../components/product/VariantPicker'
import { Seo } from '../components/Seo'
import { useCatalog } from '../data/catalog'
import type { Product } from '../data/types'
import { finalPrice, relatedProducts } from '../lib/catalog'
import { pageUrl, plainText } from '../lib/format'
import { breadcrumbJsonLd, productJsonLd } from '../lib/structured-data'
import { fillTemplate, whatsappUrl } from '../lib/whatsapp'
import { PageLoading } from '../components/PageLoading'
import NotFoundPage from './NotFoundPage'

const DEFAULT_MESSAGE = 'Olá! Tenho interesse em: {produto}{variacao} — {preco}. {link}'
const DEFAULT_SOLD_OUT = 'Olá! Vi que {produto}{variacao} está esgotado. Pode me avisar quando chegar? {link}'

function defaultSelection(product: Product) {
  const selection: Record<string, string> = {}
  for (const group of product.variants) {
    const option = group.options.find((o) => !o.soldOut) ?? group.options[0]
    if (option) selection[group.name] = option.label
  }
  return selection
}

/** Preço da combinação escolhida (uma variação pode ter preço próprio, ex.: 100 ml) */
function priceFor(product: Product, selection: Record<string, string>) {
  for (const group of product.variants) {
    const option = group.options.find((o) => o.label === selection[group.name])
    if (option?.price) return { price: option.price, salePrice: null }
  }
  return { price: product.price, salePrice: product.salePrice }
}

export default function ProductPage() {
  const { productBySlug, live } = useCatalog()
  const { slug = '' } = useParams()
  const product = productBySlug.get(slug)
  if (!product) return live === 'pending' ? <PageLoading /> : <NotFoundPage />
  return <ProductView key={product.slug} product={product} />
}

function ProductView({ product }: { product: Product }) {
  const { products, store } = useCatalog()
  const [selection, setSelection] = useState(() => defaultSelection(product))
  const { price, salePrice } = priceFor(product, selection)
  const url = pageUrl(`/produto/${product.slug}`)
  const related = useMemo(() => relatedProducts(products, product), [product])

  const message = fillTemplate(
    product.available ? store.whatsappMessage || DEFAULT_MESSAGE : store.whatsappSoldOutMessage || DEFAULT_SOLD_OUT,
    { name: product.name, price: finalPrice({ price, salePrice }), selection, link: url },
    store.name,
  )
  const buyUrl = whatsappUrl(store.whatsapp, message)

  const crumbs = [
    { name: 'Início', path: '/' },
    ...(product.categoryName ? [{ name: product.categoryName, path: `/categoria/${product.category}` }] : []),
    { name: product.name, path: `/produto/${product.slug}` },
  ]

  return (
    <>
      <Seo
        title={product.seoTitle || product.name}
        description={product.seoDescription || product.short || plainText(product.description)}
        path={`/produto/${product.slug}`}
        image={product.shareImage}
        type="product"
        jsonLd={[productJsonLd(product, store.name), breadcrumbJsonLd(crumbs)]}
      />

      <div className="container-site pt-20 lg:pt-24">
        <Breadcrumbs items={crumbs} />
      </div>

      <section className="container-site grid-12 gap-y-10 pt-4 pb-20 md:pb-28 lg:pt-6">
        <div className="col-span-12 lg:col-span-7">
          <ProductGallery product={product} />
        </div>

        <div className="col-span-12 lg:col-span-5 lg:col-start-8 xl:col-span-4 xl:col-start-9">
          <div className="lg:sticky lg:top-24">
            {product.categoryName ? (
              <p className="eyebrow text-stone-ink">
                <Link to={`/categoria/${product.category}`} className="link-line py-1">
                  {product.categoryName}
                </Link>
                {product.subcategory ? <span> · {product.subcategory}</span> : null}
              </p>
            ) : null}
            <h1 className="title-md mt-4 lg:text-[2.75rem]">{product.name}</h1>
            <Price price={price} salePrice={salePrice} size="lg" className="mt-5" />
            {product.short ? <p className="mt-6 text-stone-ink">{product.short}</p> : null}

            {product.variants.length ? (
              <div className="mt-9">
                <VariantPicker
                  groups={product.variants}
                  selected={selection}
                  onChange={(group, value) => setSelection((s) => ({ ...s, [group]: value }))}
                />
              </div>
            ) : null}

            <p className="mt-8 flex items-center gap-2.5 text-sm">
              <span aria-hidden="true" className={product.available ? 'h-1.5 w-1.5 rounded-full bg-nude' : 'h-1.5 w-1.5 rounded-full bg-stone'} />
              {product.available ? 'Disponível' : 'Esgotado no momento'}
            </p>

            <a
              href={buyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={product.available ? 'btn btn-primary mt-4 w-full' : 'btn btn-outline mt-4 w-full'}
            >
              <Icon name="whatsapp" size={19} />
              {product.available ? 'Comprar pelo WhatsApp' : 'Avise-me quando chegar'}
              <span className="sr-only">(abre o WhatsApp em nova aba)</span>
            </a>
            <p className="mt-4 text-center text-[0.8rem] text-stone-ink">
              Você conversa direto com a nossa equipe para combinar pagamento e entrega.
            </p>

            <div className="mt-8 border-t border-line">
              {product.descriptionHtml ? (
                <Accordion title="Descrição" open>
                  <div className="prose-loja text-ink/90" dangerouslySetInnerHTML={{ __html: product.descriptionHtml }} />
                </Accordion>
              ) : null}
              {product.howToUseHtml ? (
                <Accordion title="Modo de uso">
                  <div className="prose-loja text-ink/90" dangerouslySetInnerHTML={{ __html: product.howToUseHtml }} />
                </Accordion>
              ) : null}
              {product.ingredientsHtml ? (
                <Accordion title="Ingredientes e composição">
                  <div className="prose-loja text-sm text-stone-ink" dangerouslySetInnerHTML={{ __html: product.ingredientsHtml }} />
                </Accordion>
              ) : null}
            </div>

            <div className="mt-4">
              <ShareButton title={product.name} url={url} />
            </div>
          </div>
        </div>
      </section>

      {related.length ? (
        <section aria-labelledby="relacionados-titulo" className="border-t border-line bg-sand/50 py-16 md:py-24">
          <div className="container-site">
            <h2 id="relacionados-titulo" className="title-md mb-10 md:mb-14">
              Você também pode gostar
            </h2>
            <ProductGrid products={related} className="xl:grid-cols-4" />
          </div>
        </section>
      ) : null}
    </>
  )
}
