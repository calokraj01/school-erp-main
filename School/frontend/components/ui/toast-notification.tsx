"use client"

import type React from "react"

import { AlertCircle, CheckCircle, Info, XCircle } from "lucide-react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const toastVariants = cva(
  "group pointer-events-auto relative flex w-full items-center justify-between space-x-4 overflow-hidden rounded-md border p-4 pr-8 shadow-lg transition-all",
  {
    variants: {
      variant: {
        default: "bg-background border",
        success: "bg-green-50 border-green-200 text-green-800",
        destructive: "bg-red-50 border-red-200 text-red-800",
        warning: "bg-yellow-50 border-yellow-200 text-yellow-800",
        info: "bg-blue-50 border-blue-200 text-blue-800",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
)

const iconMap = {
  default: Info,
  success: CheckCircle,
  destructive: XCircle,
  warning: AlertCircle,
  info: Info,
}

export interface ToastNotificationProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof toastVariants> {
  title?: string
  description?: string
  onClose?: () => void
}

export function ToastNotification({
  className,
  variant = "default",
  title,
  description,
  onClose,
  ...props
}: ToastNotificationProps) {
  const Icon = iconMap[variant || "default"]

  return (
    <div className={cn(toastVariants({ variant }), className)} {...props}>
      <div className="flex items-start gap-3">
        <Icon className="h-5 w-5" />
        <div className="grid gap-1">
          {title && <div className="font-medium">{title}</div>}
          {description && <div className="text-sm opacity-90">{description}</div>}
        </div>
      </div>
      {onClose && (
        <button
          onClick={onClose}
          className="absolute right-2 top-2 rounded-md p-1 text-foreground/50 opacity-70 transition-opacity hover:text-foreground hover:opacity-100"
        >
          <XCircle className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}
