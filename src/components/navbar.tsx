"use client"

import { useScrollTop } from "@/hooks/use-scroll-top";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { ModeToggle } from "@/components/mode-toggle";
import SignInButton from "./SignInButton";
import { Session } from "next-auth";
import UserAccountNav from "./UserAccountNav";
import { MobileSidebar } from "./mobile-sidebar";


export const Navbar = ({ session, sidebarVisible } : { session: Session | null, sidebarVisible: boolean}) => {
  const scrolled = useScrollTop();
  
  return (
    <div className={cn("shell-navbar z-50 fixed top-0 flex items-center w-full p-6 bg-background/80 backdrop-blur-md border-b border-border/60", scrolled && "shadow-sm")}>
      {!sidebarVisible && <Logo /> } 
      
      <div className={cn("md:ml-auto md:justify-end justify-between w-full flex items-center gap-x-2", sidebarVisible && "md:mr-56") }>
        <div className="sm:ml-auto flex justify-between">
        <ModeToggle />
          {sidebarVisible && <MobileSidebar /> }
        </div>
        
  
        { session?.user? 
        <UserAccountNav user={session.user}/> : 
        <SignInButton text="Sign in" />
        }
        
      </div>
    </div>
  )
} 