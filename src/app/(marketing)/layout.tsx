// Shell chrome (navbar, sidebar, 3D content panel) lives in the root layout's
// AppShell — the marketing page keeps only its own dotted backdrop.
const MarketingLayout = ({ children } : { children: React.ReactNode }) => {
  return (
    <div className="h-full dark:bg-[#0f0f14]">
      <main className="h-full pt-20 pattern-dots">
        {children}
      </main>
    </div>
  )
}

export default MarketingLayout
