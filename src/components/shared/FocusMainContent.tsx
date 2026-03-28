"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"

export function FocusMainContent() {
  const pathname = usePathname()

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const element = document.getElementById("main-content")
      if (element instanceof HTMLElement) {
        element.focus({ preventScroll: true })
      }
    })

    return () => window.cancelAnimationFrame(frame)
  }, [pathname])

  return null
}
