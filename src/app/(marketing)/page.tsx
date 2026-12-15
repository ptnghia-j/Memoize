import HeroCanvasWrapper from "./_components/hero-canvas-wrapper"
import { Heading } from "./_components/heading"
import { Heroes } from "./_components/heroes"
import { Footer } from "./_components/footer"

import { getAuthSession } from "@/lib/nextauth"

const MarketingPage = async () => {
  const session = await getAuthSession()

  return (
    <div className="min-h-full flex flex-col">
      {/* Hero Section — the 3D scene is a background layer beneath the copy */}
      <div className="relative">
        <HeroCanvasWrapper />
        <section className="relative z-10 flex flex-col items-center justify-center text-center px-6 pt-24 pb-16 md:pt-32 md:pb-24">
          <Heading session={session}/>
        </section>
      </div>

      {/* Features Section */}
      <section className="px-6 pb-20 md:pb-28">
        <Heroes/>
      </section>

      <Footer />
    </div>
  )
}

export default MarketingPage
