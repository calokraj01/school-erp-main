import * as React from "react"
import { cva } from "class-variance-authority"

import { cn } from "@/lib/utils"

const inputVariants = cva(
  "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      size: {
        default: "h-9 px-3 py-1", // Adjusted from h-10
        sm: "h-8 rounded-md px-2 text-xs", // Adjusted from h-9 px-3
        lg: "h-10 rounded-md px-4", // Adjusted from h-11 px-8
      },
    },
    defaultVariants: {
      size: "default",
    },
  },
)

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return <input type={type} className={cn(inputVariants(), className)} ref={ref} {...props} />
  },
)
Input.displayName = "Input"

export { Input }
