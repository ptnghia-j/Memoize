import { getAuthSession } from "@/lib/nextauth"
import { redirect } from "next/navigation"

// Shell chrome (navbar, sidebar, 3D content panel) lives in the root layout's
// AppShell — this layout only guards the authenticated area.
const FlashcardLayout = async ({ children } : {children : React.ReactNode}) => {
  const session = await getAuthSession()

  if (!session?.user) {
    return redirect('/')
  }

  return <>{children}</>
}

export default FlashcardLayout
