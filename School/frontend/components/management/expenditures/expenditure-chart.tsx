"use client"

import { ChartTooltip } from "@/components/ui/chart"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart" // Assuming ChartTooltipContent is from here
import type { MonthlyExpenditureSummary } from "@/schemas/expenditure-types"
import { Loader2 } from "lucide-react"
import type { Expenditure } from "@/schemas/expenditure-types"

interface ExpenditureChartProps {
  summaryData: MonthlyExpenditureSummary[]
  isLoading?: boolean
  className?: string
  expenditures?: Expenditure[] // Add this prop to handle expenditures directly
}

export function ExpenditureChart({ summaryData, isLoading = false, className, expenditures }: ExpenditureChartProps) {
  // Process expenditures into monthly summary if summaryData is not provided
  const processedData = summaryData || (expenditures ? processExpendituresIntoMonthlySummary(expenditures) : [])

  function processExpendituresIntoMonthlySummary(expenditures: Expenditure[]): MonthlyExpenditureSummary[] {
    const monthlyData: { [key: string]: number } = {}

    expenditures.forEach((exp) => {
      const date = new Date(exp.date)
      const monthKey = date.toLocaleDateString("en-US", { year: "numeric", month: "short" })
      monthlyData[monthKey] = (monthlyData[monthKey] || 0) + exp.amount
    })

    return Object.entries(monthlyData).map(([month, total_amount]) => ({
      month,
      total_amount,
    }))
  }

  const chartConfig = {
    total_amount: {
      label: "Total Expenditure",
      color: "hsl(var(--chart-1))", // Ensure this CSS variable is defined
    },
  }

  return (
    <Card className={className}>
      {" "}
      {/* Apply passed className here */}
      <CardHeader>
        <CardTitle>Monthly Expenditure Summary</CardTitle>
        <CardDescription>Visualizing total expenditures per month.</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 pb-0 overflow-hidden">
        {" "}
        {/* Ensure CardContent can expand and remove bottom padding if chart has its own */}
        {isLoading ? (
          <div className="h-full flex justify-center items-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="ml-2">Loading chart data...</p>
          </div>
        ) : !processedData || processedData.length === 0 ? (
          <div className="h-full flex justify-center items-center">
            <p className="text-muted-foreground">No expenditure data available for the chart.</p>
          </div>
        ) : (
          <ChartContainer config={chartConfig} className="h-full w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={processedData} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis tickFormatter={(value) => `₹${value / 1000}k`} />
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      indicator="dashed"
                      formatter={(value) => [`₹${Number(value).toLocaleString("en-IN")}`, "Total Expenditure"]}
                    />
                  }
                />
                <Bar dataKey="total_amount" fill="var(--color-total_amount)" radius={4} />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
