"use client"

import type * as React from "react"
import { ThemeProvider as NextThemesProvider } from "next-themes"

interface ThemeProviderProps extends React.PropsWithChildren {
  [key: string]: any
}

function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>
}

function useTheme() {
  return {
    theme: "dark",
    setTheme: (theme: string) => {},
  }
}

export { ThemeProvider, useTheme }
