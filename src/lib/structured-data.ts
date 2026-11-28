import type { Category, Product, StoreSettings } from '../data/types'
import { finalPrice } from './catalog'
import { assetUrl, pageUrl } from './format'

export function storeJsonLd(store: StoreSettings) {
  const a = store.address ?? {}
  const sameAs = Object.entries(store.social ?? {})
    .filter(([key, value]) => key !== 'instagramHandle' && typeof value === 'string' && /^https?:\/\//.test(value))
    .map(([, value]) => value as string)
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: store.name,
      url: pageUrl('/'),
      inLanguage: 'pt-BR',
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${pageUrl('/busca')}?q={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Store',
      name: store.name,
      description: store.seo?.description,
      url: pageUrl('/'),
      image: assetUrl(store.shareImage),
      logo: assetUrl(store.logo?.src),
      telephone: store.phone || undefined,
      email: store.email || undefined,
      address: a.street
        ? {
            '@type': 'PostalAddress',
            streetAddress: a.street,
            addressLocality: a.city,
            addressRegion: a.state,
            postalCode: a.zip,
            addressCountry: 'BR',
          }
        : undefined,
      sameAs: sameAs.length ? sameAs : undefined,
    },
  ]
}

export function productJsonLd(product: Product, storeName: string) {
  const url = pageUrl(`/produto/${product.slug}`)
  const optionPrices = product.variants.flatMap((g) => g.options.map((o) => o.price).filter((p): p is number => !!p))
  const prices = [finalPrice(product), ...optionPrices]
  const low = Math.min(...prices)
  const high = Math.max(...prices)
  const availability = product.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
  const offers =
    low !== high
      ? {
          '@type': 'AggregateOffer',
          priceCurrency: 'BRL',
          lowPrice: low.toFixed(2),
          highPrice: high.toFixed(2),
          offerCount: prices.length,
          availability,
          url,
        }
      : {
          '@type': 'Offer',
          priceCurrency: 'BRL',
          price: low.toFixed(2),
          availability,
          itemCondition: 'https://schema.org/NewCondition',
          url,
          seller: { '@type': 'Organization', name: storeName },
        }
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.seoDescription || product.short || undefined,
    image: product.images.map((i) => assetUrl(i.image.src)),
    sku: product.sku || product.slug,
    category: product.categoryName || undefined,
    brand: { '@type': 'Brand', name: storeName },
    offers,
  }
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: pageUrl(item.path),
    })),
  }
}

export function categoryJsonLd(category: Category, products: Product[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: category.name,
    description: category.description,
    url: pageUrl(`/categoria/${category.slug}`),
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: products.slice(0, 30).map((p, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: pageUrl(`/produto/${p.slug}`),
        name: p.name,
      })),
    },
  }
}
