"use client";

import { useEffect, useState, useCallback } from "react";
import { expenditureService } from "@/lib/api/expenditure-service";
import type {
  Expenditure,
  ExpenditureCreate,
  ExpenditureUpdate,
  MonthlyExpenditureSummary,
} from "@/schemas/expenditure-types";
import { AddExpenditureForm } from "@/components/management/expenditures/add-expenditure-form";
import { ExpenditureTable } from "@/components/management/expenditures/expenditure-table";
import { EditExpenditureModal } from "@/components/management/expenditures/edit-expenditure-modal";
import { ExpenditureChart } from "@/components/management/expenditures/expenditure-chart";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { AlertCircle, CheckCircle2, Download } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { TotalExpenditureKPI } from "@/components/management/expenditures/total-expenditure-kpi";
import { Button } from "@/components/ui/button";

// --- IMPORTANT: AUTHENTICATION ---
const getAuthToken = (): string | null => {
  const MOCK_TOKEN_PLACEHOLDER = "your_jwt_token_here_REPLACE_ME";
  if (MOCK_TOKEN_PLACEHOLDER === "your_jwt_token_here_REPLACE_ME") {
    console.warn(
      "CRITICAL: Using placeholder MOCK_TOKEN. API calls will likely fail or be unauthorized. Implement actual token retrieval in getAuthToken()."
    );
  }
  return MOCK_TOKEN_PLACEHOLDER;
};
// --- END IMPORTANT: AUTHENTICATION ---

export default function ExpendituresPage() {
  const [expenditures, setExpenditures] = useState<Expenditure[]>([]);
  const [summaryData, setSummaryData] = useState<MonthlyExpenditureSummary[]>(
    []
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeletingId, setIsDeletingId] = useState<number | null>(null);

  const [editingExpenditure, setEditingExpenditure] =
    useState<Expenditure | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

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

  const handleApiAction = async (
    action: () => Promise<any>,
    successMessage: string,
    errorMessagePrefix: string
  ) => {
    const token = getAuthToken();
    if (!token) {
      setError("Authentication token is missing. Please log in.");
      setAuthError(true);
      toast({
        variant: "destructive",
        title: "Authentication Error",
        description: "Please log in.",
      });
      return false;
    }
    setIsSubmitting(true);
    setError(null);
    setAuthError(false);
    try {
      await action();
      toast({
        title: "Success!",
        description: successMessage,
        action: <CheckCircle2 className="text-green-500" />,
      });
      await fetchData();
      return true;
    } catch (err: any) {
      const detailedError =
        err.response?.data?.detail ||
        err.message ||
        "Could not perform action.";
      setError(detailedError);
      toast({
        variant: "destructive",
        title: `Error: ${errorMessagePrefix}`,
        description: detailedError,
      });
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddExpenditure = async (data: ExpenditureCreate) => {
    await handleApiAction(
      () => expenditureService.createExpenditure(getAuthToken()!, data),
      "Expenditure added successfully.",
      "Add Expenditure"
    );
  };

  // This is the function that will be passed to AddExpenditureForm
  const handleExpenditureAdded = useCallback(() => {
    fetchData();
  }, [fetchData]);

  const handleEditExpenditure = (expenditure: Expenditure) => {
    setEditingExpenditure(expenditure);
    setIsEditModalOpen(true);
  };

  const handleUpdateExpenditure = async (
    id: number,
    data: ExpenditureUpdate
  ) => {
    const success = await handleApiAction(
      () => expenditureService.updateExpenditure(getAuthToken()!, id, data),
      "Expenditure updated successfully.",
      "Update Expenditure"
    );
    if (success) {
      setIsEditModalOpen(false);
      setEditingExpenditure(null);
    }
  };

  const handleDeleteExpenditure = async (id: number) => {
    if (
      !confirm(
        "Are you sure you want to delete this expenditure? This action cannot be undone."
      )
    )
      return;
    setIsDeletingId(id);
    await handleApiAction(
      () => expenditureService.deleteExpenditure(getAuthToken()!, id),
      "Expenditure deleted successfully.",
      "Delete Expenditure"
    );
    setIsDeletingId(null);
  };

  // Wrapper for EditExpenditureModal to match expected signature
  const handleEditModalSubmit = (values: {
    description: string;
    amount: string;
    date: Date;
    category: string;
  }) => {
    if (editingExpenditure) {
      // Convert amount to number and date to string for ExpenditureUpdate
      const updateData = {
        ...values,
        amount: Number(values.amount),
        date:
          values.date instanceof Date ? values.date.toISOString() : values.date,
      };
      handleUpdateExpenditure(editingExpenditure.id, updateData);
    }
  };

  const handleEditModalDelete = (id: string) => {
    handleDeleteExpenditure(Number(id));
  };

  if (authError) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-0">
        <Alert variant="destructive" className="max-w-md text-center">
          <AlertCircle className="h-6 w-6 mx-auto mb-2" />
          <AlertTitle className="text-xl font-semibold">
            Authentication Required
          </AlertTitle>
          <AlertDescription className="mb-4">
            {error ||
              "You need to be logged in to view and manage expenditures."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div
      style={{ minHeight: "100vh", background: "#111827" }}
      className="expenditure-main-content"
    >
      <div style={{ margin: 12 }}>
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-4 mb-4 sm:mb-6">
          <h1 className="text-xl text-white sm:text-2xl ml-11 font-bold">
            Expenditure Management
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
          {/* Left Column - Stack on mobile/tablet, side-by-side on desktop */}
          <div className="flex flex-col gap-3 sm:gap-4 min-h-0 w-full lg:w-1/2">
            {/* KPI Card - Responsive height */}
            <div className="min-h-[100px] sm:min-h-[120px] lg:min-h-[140px]">
              <TotalExpenditureKPI
                expenditures={expenditures}
                isLoading={isLoading && expenditures.length === 0}
                className="h-full"
              />
            </div>

            {/* Add Form Card - Responsive height */}
            <div className="min-h-[200px] sm:min-h-[220px] lg:min-h-[240px]">
              <Card className="h-full flex flex-col">
                <CardHeader className="flex-shrink-0 pb-2 sm:pb-4">
                  <CardTitle className="text-base sm:text-lg">
                    Add New Expenditure
                  </CardTitle>
                  <CardDescription className="text-sm">
                    Fill in the details to record a new transaction.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1 p-3 sm:p-4 overflow-y-auto">
                  <AddExpenditureForm
                    onSubmit={handleAddExpenditure}
                    isLoading={isSubmitting}
                    onExpenditureAdded={handleExpenditureAdded}
                  />
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Right Column - Stack on mobile/tablet, side-by-side on desktop */}
          <div className="flex flex-col gap-3 sm:gap-4 min-h-0 w-full lg:w-1/2">
            {/* Chart Card - Responsive height (now larger and on top) */}
            <div
              className="graph-card-responsive w-full max-w-[98vw] mx-auto h-[280px] overflow-hidden"
              style={{ minWidth: 0 }}
            >
              <div className="w-full h-full overflow-hidden">
                <ExpenditureChart
                  summaryData={summaryData}
                  isLoading={isLoading && summaryData.length === 0}
                  className="w-full h-full text-xs sm:text-sm px-2 sm:px-3 overflow-hidden"
                />
              </div>
            </div>

            {/* Expenditure History Table - Responsive height (now smaller and below) */}
            <div className="w-full max-w-[98vw] mx-auto h-[320px] overflow-hidden sm:min-h-[300px] sm:max-h-[300px] lg:min-h-[300px] lg:max-h-[300px] flex-1">
              <Card className="h-full flex flex-col">
                <CardHeader className="flex-shrink-0 pb-2 sm:pb-4">
                  <CardTitle className="text-base sm:text-lg">
                    Expenditure History
                  </CardTitle>
                  <CardDescription className="text-sm">
                    View and manage all recorded expenditures.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto p-3 sm:p-4">
                  <div className="h-full">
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
        </div>

        {editingExpenditure && (
          <EditExpenditureModal
            open={isEditModalOpen}
            setOpen={(open: boolean) => {
              setIsEditModalOpen(open);
              if (!open) setEditingExpenditure(null);
            }}
            expenditure={editingExpenditure}
            onSubmit={handleEditModalSubmit}
            onDelete={handleEditModalDelete}
            loading={isSubmitting}
          />
        )}
      </div>
      <style jsx>{`
        @media (min-width: 1020px) and (max-width: 1180px) {
          .expenditure-main-content {
            margin-left: 260px;
          }
        }
        @media (min-width: 421px) {
          .graph-card-responsive {
            width: 320px !important;
            height: 280px !important;
            max-width: 320px !important;
          }
        }
      `}</style>
    </div>
  );
}
