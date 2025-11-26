"use client";

import { useEffect, useState, useCallback } from "react";
import { expenditureService } from "@/lib/api/expenditure-service";
import type {
  Expenditure,
  MonthlyExpenditureSummary,
} from "@/schemas/expenditure-types";
import { ExpenditureTable } from "@/components/management/expenditures/expenditure-table";
import { ExpenditureChart } from "@/components/management/expenditures/expenditure-chart";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { AlertCircle, Download } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { TotalExpenditureKPI } from "@/components/management/expenditures/total-expenditure-kpi";
import { Button } from "@/components/ui/button";

// --- IMPORTANT: AUTHENTICATION ---
const getAuthToken = (): string | null => {
  const token = localStorage.getItem("token");
  if (!token) {
    console.warn("No authentication token found in localStorage");
  }
  return token;
};
// --- END IMPORTANT: AUTHENTICATION ---

export default function DirectorTransactionsPage() {
  const [expenditures, setExpenditures] = useState<Expenditure[]>([]);
  const [summaryData, setSummaryData] = useState<MonthlyExpenditureSummary[]>(
    []
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isDeletingId, setIsDeletingId] = useState<number | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<boolean>(false);
  const { toast } = useToast();

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setAuthError(false);
    const token = getAuthToken();
    if (!token) {
      setError("Authentication token is missing. Please log in.");
      setAuthError(true);
      setIsLoading(false);
      setExpenditures([]);
      setSummaryData([]);
      return;
    }
    try {
      const [expendituresData, summaryResult] = await Promise.all([
        expenditureService.getExpenditures(token),
        expenditureService.getMonthlyExpenditureSummary(token),
      ]);
      setExpenditures(Array.isArray(expendituresData) ? expendituresData : []);
      setSummaryData(Array.isArray(summaryResult) ? summaryResult : []);
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.detail ||
        err.message ||
        "Failed to load expenditure data.";
      setError(errorMessage);
      setExpenditures([]);
      setSummaryData([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleEditExpenditure = (expenditure: Expenditure) => {
    // Directors can only view, not edit
    toast({
      title: "View Only",
      description: "Directors can only view expenditures, not edit them.",
    });
  };

  const handleDeleteExpenditure = async (id: number) => {
    // Directors can only view, not delete
    toast({
      title: "View Only",
      description: "Directors can only view expenditures, not delete them.",
    });
  };

  if (authError) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-124px)] p-4">
        <Alert variant="destructive" className="max-w-md text-center">
          <AlertCircle className="h-6 w-6 mx-auto mb-2" />
          <AlertTitle className="text-xl font-semibold">
            Authentication Required
          </AlertTitle>
          <AlertDescription className="mb-4">
            {error || "You need to be logged in to view expenditures."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-2 sm:p-4 space-y-3 sm:space-y-4 bg-[#121212]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-4 mb-4 sm:mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-white">
          Expenditure Tracking
        </h1>
        <div className="flex items-center gap-3">
          <Button
            variant="default"
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm sm:text-base"
          >
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {error && !authError && (
        <Alert variant="destructive" className="flex-shrink-0">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>An Error Occurred</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Main Content - Responsive Layout */}
      <div className="flex flex-col lg:flex-row gap-3 sm:gap-4 flex-1 min-h-0">
        {/* For small and medium devices, stack all cards vertically with spacing */}
        <div className="flex flex-col w-full lg:w-1/2">
          {/* KPI Card */}
          <div className="w-full mb-4">
            <TotalExpenditureKPI
              expenditures={expenditures}
              isLoading={isLoading && expenditures.length === 0}
              className="h-full"
            />
          </div>
          {/* Expenditure History Card */}
          <div className="w-full mb-4">
            <Card className="h-full flex flex-col">
              <CardHeader className="flex-shrink-0 pb-2 sm:pb-4">
                <CardTitle className="text-base sm:text-lg">
                  Expenditure History
                </CardTitle>
                <CardDescription className="text-sm">
                  View all recorded expenditures (Read-only for Directors).
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 p-2 sm:p-3 md:p-4 overflow-y-auto text-xs sm:text-sm md:text-base max-h-[180px] sm:max-h-[200px] md:max-h-[240px] lg:max-h-[260px]">
                <div className="h-full min-h-0">
                  <ExpenditureTable
                    expenditures={expenditures}
                    onEdit={handleEditExpenditure}
                    onDelete={handleDeleteExpenditure}
                    isLoading={isLoading && expenditures.length === 0}
                    isDeletingId={isDeletingId}
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
        <div className="flex flex-col w-full lg:w-1/2">
          {/* Monthly Expenditure Summary Card */}
          <div className="w-full mb-4">
            <div className="h-[320px] w-full max-w-[520px] mx-auto">
              <ExpenditureChart
                summaryData={summaryData}
                isLoading={isLoading && summaryData.length === 0}
                className="h-[320px] w-full max-w-[520px] mx-auto text-base px-4"
              />
            </div>
          </div>
          {/* Director View Card */}
          <div className="w-full">
            <Card className="h-full flex flex-col">
              <CardHeader className="flex-shrink-0 pb-2 sm:pb-4">
                <CardTitle className="text-base sm:text-lg">
                  Director View
                </CardTitle>
                <CardDescription className="text-sm">
                  You can view all expenditure records and analytics.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 p-3 sm:p-4">
                <div className="space-y-4">
                  <div className="text-sm text-gray-600">
                    <p>• View all expenditure records</p>
                    <p>• Export expenditure data</p>
                    <p>• Monitor spending trends</p>
                    <p>• Track monthly summaries</p>
                  </div>
                  <div className="text-xs text-gray-500">
                    Total Records: {expenditures.length}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
