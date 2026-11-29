import { BrandBand } from '../components/BrandBand'
import { CategoriesSection } from '../components/home/CategoriesSection'
import { Hero } from '../components/home/Hero'
import { Highlights } from '../components/home/Highlights'
import { InstagramGallery } from '../components/home/InstagramGallery'
import { NewArrivals } from '../components/home/NewArrivals'
import { Testimonials } from '../components/home/Testimonials'
import { Seo } from '../components/Seo'
import { useCatalog } from '../data/catalog'
import { storeJsonLd } from '../lib/structured-data'

export default function HomePage() {
  const { store } = useCatalog()
  return (
    <>
      <Seo path="/" jsonLd={storeJsonLd(store)} />
      <Hero />
      <NewArrivals />
      <CategoriesSection />
      <Highlights />
      <BrandBand />
      <Testimonials />
      <InstagramGallery />
    </>
  )
}
