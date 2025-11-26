"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { Expenditure } from "@/schemas/expenditure-types";
import { TrendingUp, TrendingDown, Minus } from "lucide-react"; // Added IndianRupee
import { cn } from "@/lib/utils";

interface TotalExpenditureKPIProps {
  expenditures: Expenditure[];
  isLoading: boolean;
  className?: string;
}

type TimePeriod = "all" | "current_month" | "last_month" | "current_year";

const formatCurrency = (amount: number) => {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export function TotalExpenditureKPI({
  expenditures,
  isLoading,
  className,
}: TotalExpenditureKPIProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>("all");
  const [total, setTotal] = useState(0);
  const [comparison, setComparison] = useState<{
    percentage: number;
    trend: "up" | "down" | "neutral";
  } | null>(null);

  useEffect(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let filteredExpenditures = expenditures;
    let previousPeriodExpenditures: Expenditure[] = [];

    switch (selectedPeriod) {
      case "current_month":
        filteredExpenditures = expenditures.filter((exp) => {
          const expDate = new Date(exp.date);
          return (
            expDate.getMonth() === currentMonth &&
            expDate.getFullYear() === currentYear
          );
        });
        // Previous month for comparison
        previousPeriodExpenditures = expenditures.filter((exp) => {
          const expDate = new Date(exp.date);
          const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
          const prevMonthYear =
            currentMonth === 0 ? currentYear - 1 : currentYear;
          return (
            expDate.getMonth() === prevMonth &&
            expDate.getFullYear() === prevMonthYear
          );
        });
        break;
      case "last_month":
        const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
        const lastMonthYear =
          currentMonth === 0 ? currentYear - 1 : currentYear;
        filteredExpenditures = expenditures.filter((exp) => {
          const expDate = new Date(exp.date);
          return (
            expDate.getMonth() === lastMonth &&
            expDate.getFullYear() === lastMonthYear
          );
        });
        // Month before last for comparison
        const monthBeforeLast = lastMonth === 0 ? 11 : lastMonth - 1;
        const monthBeforeLastYear =
          lastMonth === 0 ? lastMonthYear - 1 : lastMonthYear;
        previousPeriodExpenditures = expenditures.filter((exp) => {
          const expDate = new Date(exp.date);
          return (
            expDate.getMonth() === monthBeforeLast &&
            expDate.getFullYear() === monthBeforeLastYear
          );
        });
        break;
      case "current_year":
        filteredExpenditures = expenditures.filter(
          (exp) => new Date(exp.date).getFullYear() === currentYear
        );
        // Previous year for comparison
        previousPeriodExpenditures = expenditures.filter(
          (exp) => new Date(exp.date).getFullYear() === currentYear - 1
        );
        break;
      case "all":
      default:
        // No comparison for "all time"
        break;
    }

    const currentTotal = filteredExpenditures.reduce(
      (sum, exp) => sum + exp.amount,
      0
    );
    setTotal(currentTotal);

    if (selectedPeriod !== "all" && previousPeriodExpenditures.length > 0) {
      const previousTotal = previousPeriodExpenditures.reduce(
        (sum, exp) => sum + exp.amount,
        0
      );
      if (previousTotal > 0) {
        const percentageChange =
          ((currentTotal - previousTotal) / previousTotal) * 100;
        setComparison({
          percentage: Math.abs(percentageChange),
          trend:
            percentageChange > 0
              ? "up"
              : percentageChange < 0
              ? "down"
              : "neutral",
        });
      } else if (currentTotal > 0) {
        // Previous total was 0, current is > 0, consider it an upward trend
        setComparison({ percentage: 100, trend: "up" });
      } else {
        setComparison(null); // Both 0 or previous 0 and current 0
      }
    } else {
      setComparison(null);
    }
  }, [expenditures, selectedPeriod]);

  const TrendIcon =
    comparison?.trend === "up"
      ? TrendingUp
      : comparison?.trend === "down"
      ? TrendingDown
      : Minus;

  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-sm md:text-base lg:text-lg font-medium">
          Total Expenditure
        </CardTitle>
        <Select
          value={selectedPeriod}
          onValueChange={(value) => setSelectedPeriod(value as TimePeriod)}
        >
          <SelectTrigger className="w-[120px] h-7 text-xs md:w-[160px] md:h-8 md:text-sm lg:w-[180px] lg:h-9 lg:text-base">
            <SelectValue placeholder="Select period" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Time</SelectItem>
            <SelectItem value="current_month">Current Month</SelectItem>
            <SelectItem value="last_month">Last Month</SelectItem>
            <SelectItem value="current_year">Current Year</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent className="flex flex-col flex-1 justify-center py-2 md:py-4 lg:py-6">
        {isLoading ? (
          <>
            <Skeleton className="h-8 w-3/4 mb-2 md:h-10 md:mb-3 lg:h-12 lg:mb-4" />
            <Skeleton className="h-3 w-1/2 md:h-4 lg:h-5" />
          </>
        ) : (
          <>
            <div className="text-lg md:text-2xl lg:text-4xl font-bold flex items-center">
              {formatCurrency(total)}
            </div>
            <CardDescription className="text-xs md:text-sm lg:text-base text-muted-foreground mt-1 md:mt-2 lg:mt-3 px-2 sm:px-0">
              {selectedPeriod === "all"
                ? "Displaying all recorded expenditures."
                : `Expenditures for ${selectedPeriod.replace("_", " ")}.`}
            </CardDescription>
            {comparison && selectedPeriod !== "all" && (
              <div className="text-xs md:text-sm lg:text-base text-muted-foreground mt-2 md:mt-3 flex items-center">
                <TrendIcon
                  className={cn(
                    "h-4 w-4 mr-1 md:h-5 md:w-5 lg:h-6 lg:w-6",
                    comparison.trend === "up" && "text-red-500",
                    comparison.trend === "down" && "text-green-500"
                  )}
                />
                {comparison.trend === "neutral"
                  ? "No change from previous period."
                  : `${comparison.percentage.toFixed(1)}% ${
                      comparison.trend === "up" ? "increase" : "decrease"
                    } from previous period.`}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
