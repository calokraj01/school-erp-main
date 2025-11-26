import type React from "react"
// Stub file to prevent import errors
// This file intentionally does nothing functional.

type Toast = { id: string; title?: React.ReactNode; description?: React.ReactNode; action?: React.ReactNode } // Minimal type
type ToasterToast = Toast & {
  id: string
  title?: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  variant?: "default" | "destructive" // Minimal variants
}

const reducer = (state: any, action: any) => {
  // Dummy reducer
  switch (action.type) {
    case "ADD_TOAST":
      return {
        ...state,
        toasts: [action.toast, ...state.toasts],
      }
    case "DISMISS_TOAST":
      return {
        ...state,
        toasts: state.toasts.filter((t: any) => t.id !== action.toastId),
      }
    default:
      return state
  }
}

// Dummy useToast hook
export const useToast = () => {
  return {
    toast: () => {
      // console.log("Dummy toast called");
    },
    dismiss: () => {
      // console.log("Dummy dismiss called");
    },
    toasts: [],
  }
}
