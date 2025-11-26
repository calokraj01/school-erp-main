"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Loader2 } from "lucide-react"
import { format, startOfDay } from "date-fns"
import type { ExpenditureCreate } from "@/schemas/expenditure-types"
import { useToast } from "@/components/ui/use-toast"

const formSchema = z.object({
  reason: z.string().min(2, { message: "Reason must be at least 2 characters." }),
  amount: z.coerce.number().positive({ message: "Amount must be a positive number." }),
  date: z
    .date({
      required_error: "A date is required.",
      invalid_type_error: "A valid date is required.",
    })
    .max(startOfDay(new Date()), { message: "Date cannot be in the future." }),
})

type AddExpenditureFormValues = z.infer<typeof formSchema>

interface AddExpenditureFormProps {
  onSubmit: (data: ExpenditureCreate) => Promise<void>
  isLoading?: boolean
  onExpenditureAdded?: () => void
}

export function AddExpenditureForm({ onSubmit, isLoading = false, onExpenditureAdded }: AddExpenditureFormProps) {
  const { toast } = useToast()
  const form = useForm<AddExpenditureFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      reason: "",
      amount: undefined,
      date: new Date(),
    },
  })

  const handleFormSubmit = async (values: AddExpenditureFormValues) => {
    try {
      const dataToSubmit: ExpenditureCreate = {
        ...values,
        amount: Number(values.amount),
        date: format(values.date, "yyyy-MM-dd"),
      }

      await onSubmit(dataToSubmit)

      // Reset form after successful submission
      form.reset({
        reason: "",
        amount: undefined,
        date: new Date(),
      })

      // Call the callback if provided
      if (onExpenditureAdded && typeof onExpenditureAdded === "function") {
        onExpenditureAdded()
      }
    } catch (error) {
      console.error("Error in form submission:", error)
      toast({
        title: "Error",
        description: "Failed to add expenditure. Please try again.",
        variant: "destructive",
      })
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-3">
        <FormField
          control={form.control}
          name="reason"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reason</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Office Supplies" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="amount"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Amount</FormLabel>
              <FormControl>
                <Input type="number" placeholder="e.g., ₹150.75" {...field} value={field.value ?? ""} step="0.01" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="date"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Date of Expenditure</FormLabel>
              <FormControl>
                <Input
                  type="date"
                  max={format(new Date(), "yyyy-MM-dd")}
                  value={field.value ? format(field.value, "yyyy-MM-dd") : ""}
                  onChange={(e) => {
                    const dateValue = e.target.value ? new Date(e.target.value) : new Date()
                    field.onChange(dateValue)
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex justify-end pt-1">
          <Button type="submit" disabled={isLoading} size="sm">
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Add Expenditure
          </Button>
        </div>
      </form>
    </Form>
  )
}
