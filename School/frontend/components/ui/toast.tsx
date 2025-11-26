"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

// Dummy useToast function
const useToast = () => {
  return {
    toast: () => {}, // No-op
    dismiss: () => {}, // No-op
    toasts: [],
  }
}

export const ToastProvider = ({ children }: { children: React.ReactNode }) => <>{children}</>
export const ToastViewport = React.forwardRef<HTMLOListElement, React.HTMLAttributes<HTMLOListElement>>(
  (props, ref) => <ol ref={ref} {...props} />,
)
ToastViewport.displayName = "ToastViewport"

const toastVariants = cva("") // Empty cva
type ToastProps = React.HTMLAttributes<HTMLLIElement> &
  VariantProps<typeof toastVariants> & {
    // Add any other props that might be expected by consuming components
  }

export const Toast = React.forwardRef<HTMLLIElement, ToastProps>(({ className, variant, ...props }, ref) => {
  return (
    <li
      ref={ref}
      className="" // Empty className
      {...props}
    />
  )
})
Toast.displayName = "Toast"

export const ToastTitle = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>((props, ref) => (
  <div ref={ref} {...props} />
))
ToastTitle.displayName = "ToastTitle"

export const ToastDescription = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>((props, ref) => (
  <div ref={ref} {...props} />
))
ToastDescription.displayName = "ToastDescription"

type ToastActionElement = React.ReactElement<typeof ToastAction> // Keep type if used
export const ToastAction = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  (props, ref) => <button ref={ref} {...props} />,
)
ToastAction.displayName = "ToastAction"

export const ToastClose = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  (props, ref) => <button ref={ref} {...props} />,
)
ToastClose.displayName = "ToastClose"

export {
  type ToastProps,
  useToast, // Now exporting the dummy useToast
}
