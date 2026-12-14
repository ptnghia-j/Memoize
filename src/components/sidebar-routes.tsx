"use client"
import React from 'react'
import { BarChart3, Compass, Gamepad2, Image, LayoutDashboard, Library, Search } from "lucide-react";
import { SidebarItem } from './sidebar-item'

const appRoutes = [
  {
    icon: LayoutDashboard,
    label: "Dashboard",
    href: "/dashboard",
  },
  {
    icon: BarChart3,
    label: "Statistics",
    href: "/statistics",
  },
  {
    icon: Library,
    label: "Collections",
    href: "/flashcard/collections",
  },
  {
    icon: Search,
    label: "Search",
    href: "/flashcard/search",
  },
  {
    icon: Compass,
    label: "Quiz",
    href: "/quiz",
  },
  {
    icon: Image,
    label: "Image Gallery",
    href: "/flashcard/generatedImages",
  },
  {
    icon: Gamepad2,
    label: "Games",
    href: "/games",
  },
]

export const SidebarRoutes = () => {
  return (
    <div className="flex flex-col w-full">
      {appRoutes.map((route) => (
        <SidebarItem
          key={route.href}
          icon={route.icon}
          label={route.label}
          href={route.href}
          />
        ))
      }

    </div>
  )
}
