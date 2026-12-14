"use client";

import { usePathname } from "next/navigation";
import { SessionProvider } from "next-auth/react";
import { Navbar } from "@/components/navbar";
import { Sidebar } from "@/components/sidebar";
import type { Session } from "next-auth";

/**
 * 3D app shell (OD-1 D3). Owns the fixed navbar and sidebar chrome plus the
 * Z-animated content panel, and is the only shell surface except /games —
 * the Kaplay canvas there must own the full viewport and keyboard focus.
 *
 * The chrome sits OUTSIDE the animated panel on purpose: both are position:
 * fixed, and a transformed/perspective ancestor would become their containing
 * block and un-fix them. Depth transforms are therefore self-contained per
 * element (see .shell-* classes in globals.css) and never wrap chrome.
 */
const SHELL_EXCLUDED_ROUTES = ["/games"];

const isShellExcluded = (pathname: string) =>
  SHELL_EXCLUDED_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

export const AppShell = ({
  session,
  children,
}: {
  session: Session | null;
  children: React.ReactNode;
}) => {
  const pathname = usePathname();

  // /games renders bare, exactly as before the shell existed.
  if (isShellExcluded(pathname)) {
    return <>{children}</>;
  }

  return (
    <SessionProvider session={session}>
      <div className="h-full">
        {/* Re-keying on pathname restarts the shell-panel-enter animation on
            every route change — the Z-axis transition. Chrome stays stable. */}
        <main
          key={pathname}
          className="shell-panel-enter min-h-screen pt-20 px-4 md:px-8 md:pl-64 pb-8"
        >
          {children}
        </main>

        <Navbar session={session} sidebarVisible />
        <div className="hidden md:flex fixed inset-y-0 left-0 z-40 w-56 flex-col">
          <div className="shell-sidebar-rail h-full w-full">
            <Sidebar />
          </div>
        </div>
      </div>
    </SessionProvider>
  );
};
