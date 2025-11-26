"use client";
import { useState, useEffect } from "react";
import type React from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Search,
  DollarSign,
  Users,
  AlertCircle,
  TrendingUp,
  IndianRupee,
  ChevronsUpDown,
  Check,
  Bell,
  RotateCcw,
} from "lucide-react";
import FeeService, {
  type StudentFeeDetails,
  type FeeStatistics,
  type FeeFilterParams,
} from "@/lib/api/fee-service";
// Using ShadCN Popover/Command for Status, but basic HTML select for Classes for debugging
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { ScrollArea } from "@/components/ui/scroll-area";

const PAGE_SIZE = 50;

export default function FeeAlertsPage() {
  console.log("FEE ALERTS PAGE --- Component Mount / Re-render ---");

  const [students, setStudents] = useState<StudentFeeDetails[]>([]);
  const [statistics, setStatistics] = useState<FeeStatistics | null>(null);
  const [availableClasses, setAvailableClasses] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingFilters, setIsLoadingFilters] = useState(true);
  const [isSendingBulkAlert, setIsSendingBulkAlert] = useState(false); // NEW STATE
  const [isResettingAlerts, setIsResettingAlerts] = useState(false); // NEW STATE

  const [selectedStudent, setSelectedStudent] =
    useState<StudentFeeDetails | null>(null);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [selectedTermForPayment, setSelectedTermForPayment] = useState("");
  const [isSendingStudentAlert, setIsSendingStudentAlert] = useState(false); // NEW STATE

  const [filters, setFilters] = useState<FeeFilterParams>({
    class_name: "",
    status: "",
    search: "",
    page: 1,
    limit: PAGE_SIZE,
  });
  const [totalStudentsCount, setTotalStudentsCount] = useState(0);

  // const [classOpen, setClassOpen] = useState(false); // Not needed for HTML select
  const [statusOpen, setStatusOpen] = useState(false);

  const [searchInput, setSearchInput] = useState("");

  const statusOptions = [
    { value: "", label: "All Statuses" },
    { value: "pending", label: "Not Paid At All" },
    { value: "partially_paid", label: "Partially Paid" },
    { value: "paid", label: "Fully Paid" },
  ];

  useEffect(() => {
    console.log("FEE ALERTS PAGE - useEffect for fetching classes RUNNING");
    setIsLoadingFilters(true);
    FeeService.getAvailableClasses()
      .then((classesData) => {
        console.log("FEE ALERTS PAGE - API Response for classes:", classesData);
        if (Array.isArray(classesData)) {
          setAvailableClasses(classesData.filter(Boolean));
        } else {
          console.warn(
            "FEE ALERTS PAGE - classesData from API is not an array",
            classesData
          );
          setAvailableClasses([]);
        }
      })
      .catch((error) => {
        console.error(
          "FEE ALERTS PAGE - Error fetching available classes:",
          error
        );
        toast.error("Could not load class options.");
        setAvailableClasses([]);
      })
      .finally(() => {
        setIsLoadingFilters(false);
      });
  }, []);

  useEffect(() => {
    console.log(
      "FEE ALERTS PAGE - useEffect for fetching students/stats RUNNING, filters:",
      filters
    );
    setIsLoading(true);
    const fetchAllData = async () => {
      try {
        const alertsPromise = FeeService.getFeeAlerts(filters);
        const statsPromise = FeeService.getFeeStatistics(filters.class_name);
        const [alertsData, statsData] = await Promise.all([
          alertsPromise,
          statsPromise,
        ]);
        setStudents(alertsData || []);
        setStatistics(statsData);
        setTotalStudentsCount(statsData?.total_students || 0);
      } catch (error) {
        console.error(
          "FEE ALERTS PAGE - Error fetching students/stats data:",
          error
        );
        toast.error("Failed to load student fee data.");
        setStudents([]);
        setStatistics(null);
        setTotalStudentsCount(0);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAllData();
  }, [filters]);

  // Add this after the existing useEffects - IMPROVED FILTERING LOGIC
  const filteredStudents = students.filter((student) => {
    // Search filter
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      const matchesSearch =
        student.student_name.toLowerCase().includes(searchTerm) ||
        student.student_id.toLowerCase().includes(searchTerm);
      if (!matchesSearch) return false;
    }

    // Status filter
    if (filters.status) {
      const status = student.overall_status.toLowerCase();

      // Debug log to see what statuses we're getting
      console.log("Student status:", status, "Filter:", filters.status);

      switch (filters.status) {
        case "pending":
          return status === "pending" || status.includes("pending");
        case "partially_paid":
          return status === "partially paid" || status.includes("partial");
        case "paid":
          return status === "paid" && !status.includes("partial");
        default:
          return true;
      }
    }

    return true;
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== filters.search) {
        setFilters((prev) => ({ ...prev, search: searchInput, page: 1 }));
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchInput, filters.search]);

  const handleFilterCriteriaChange = (
    key: Extract<keyof FeeFilterParams, "class_name" | "status">,
    value: string
  ) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const handleHtmlSelectChange = (
    event: React.ChangeEvent<HTMLSelectElement>
  ) => {
    console.log("FEE ALERTS PAGE - HTML Select changed:", event.target.value);
    handleFilterCriteriaChange("class_name", event.target.value);
  };

  const handlePageNavigation = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    setFilters((prev) => ({ ...prev, page: newPage }));
  };

  // NEW FUNCTION: Handle bulk alert to partially paid students
  const handleSendBulkAlert = async () => {
    setIsSendingBulkAlert(true);
    try {
      const response = await FeeService.sendAlertToPartiallyPaidStudents();
      if (response.success) {
        toast.success(response.message);
        // Optionally refresh the data
        setFilters((prev) => ({ ...prev }));
      } else {
        toast.error(response.message || "Failed to send alerts");
      }
    } catch (error: any) {
      console.error("Error sending bulk alerts:", error);
      toast.error(error.response?.data?.detail || "Failed to send alerts");
    } finally {
      setIsSendingBulkAlert(false);
    }
  };

  // NEW FUNCTION: Handle reset all alerts
  const handleResetAlerts = async () => {
    setIsResettingAlerts(true);
    try {
      const response = await FeeService.resetAllAlerts();
      if (response.success) {
        toast.success(response.message);
        // Optionally refresh the data
        setFilters((prev) => ({ ...prev }));
      } else {
        toast.error(response.message || "Failed to reset alerts");
      }
    } catch (error: any) {
      console.error("Error resetting alerts:", error);
      toast.error(error.response?.data?.detail || "Failed to reset alerts");
    } finally {
      setIsResettingAlerts(false);
    }
  };

  // NEW FUNCTION: Handle alert to specific student
  const handleSendStudentAlert = async () => {
    if (!selectedStudent) return;

    setIsSendingStudentAlert(true);
    try {
      const response = await FeeService.sendAlertToSpecificStudent(
        selectedStudent.student_id
      );
      if (response.success) {
        toast.success(response.message);
      } else {
        toast.error(response.message || "Failed to send alert");
      }
    } catch (error: any) {
      console.error("Error sending student alert:", error);
      toast.error(error.response?.data?.detail || "Failed to send alert");
    } finally {
      setIsSendingStudentAlert(false);
    }
  };

  const handlePayment = async () => {
    // ... payment logic ...
    if (!selectedStudent || !selectedTermForPayment || !paymentAmount) {
      toast.error("Please fill in all payment details");
      return;
    }
    const amount = Number.parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid payment amount");
      return;
    }
    try {
      const response = await FeeService.recordPayment({
        student_id: selectedStudent.student_id,
        term: selectedTermForPayment,
        amount: amount,
      });
      if (response.success) {
        toast.success(response.message);
        setIsPaymentDialogOpen(false);
        setPaymentAmount("");
        if (selectedStudent) {
          FeeService.getStudentFeeDetails(selectedStudent.student_id)
            .then(setSelectedStudent)
            .catch((err) =>
              console.error("Error refreshing student details", err)
            );
        }
        setFilters((prev) => ({ ...prev })); // Trigger data re-fetch
      } else {
        toast.error(response.message || "Payment recording failed.");
      }
    } catch (error: any) {
      console.error("FEE ALERTS PAGE - Error recording payment:", error);
      toast.error(error.response?.data?.detail || "Failed to record payment");
    }
  };

  const getStatusColor = (status?: string) => {
    /* ... unchanged ... */
    switch (status?.toLowerCase()) {
      case "paid":
        return "bg-green-100 text-green-800 border-green-200";
      case "partially paid":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "pending":
        return "bg-red-100 text-red-800 border-red-200";
      case "no fees assigned":
        return "bg-sky-100 text-sky-800 border-sky-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };
  const formatCurrency = (amount?: number | null) => {
    /* ... unchanged ... */
    if (amount === null || amount === undefined) return "N/A";
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };
  // Update the pagination calculation to use filteredStudents:
  const totalPages = Math.max(
    1,
    Math.ceil(filteredStudents.length / (filters.limit || PAGE_SIZE))
  );

  // Add pagination logic for the filtered results by replacing the students grid section with:
  const startIndex = (filters.page - 1) * PAGE_SIZE;
  const endIndex = startIndex + PAGE_SIZE;
  const paginatedStudents = filteredStudents.slice(startIndex, endIndex);

  return (
    <div style={{ minHeight: "100vh", background: "#111827" }}>
      <div style={{ margin: 12 }}>
        <header className="shrink-0 p-4 sm:p-6 border-b bg-white shadow-sm">
          {/* ... header title ... */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-800">
                Fee Management
              </h1>
              <p className="text-sm text-gray-500">
                Monitor and manage student fee payments efficiently.
              </p>
            </div>
          </div>

          {/* ALERT BUTTONS - Added above statistics */}
          <div className="mt-4 mb-4 flex flex-wrap gap-3">
            <Button
              onClick={handleSendBulkAlert}
              disabled={isSendingBulkAlert}
              className="bg-orange-600 hover:bg-orange-700 text-white"
            >
              <Bell className="h-4 w-4 mr-2" />
              {isSendingBulkAlert
                ? "Sending..."
                : "Send Alert to Partially Paid Students"}
            </Button>

            {/* RESET ALERTS BUTTON */}
            <Button
              onClick={handleResetAlerts}
              disabled={isResettingAlerts}
              variant="outline"
              className="border-gray-300 hover:bg-gray-50"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              {isResettingAlerts ? "Resetting..." : "Reset Alerts"}
            </Button>
          </div>

          {/* ... statistics cards ... */}
          {statistics && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-4">
              <Card className="shadow-sm">
                <CardContent className="p-3 sm:p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-gray-500">
                        Total Students
                      </p>
                      <p className="text-lg sm:text-xl font-bold text-gray-800">
                        {statistics.total_students}
                      </p>
                    </div>
                    <Users className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
                  </div>
                </CardContent>
              </Card>
              <Card className="shadow-sm">
                <CardContent className="p-3 sm:p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-gray-500">
                        Total Fees
                      </p>
                      <p className="text-lg sm:text-xl font-bold text-gray-800">
                        {formatCurrency(statistics.total_fee_amount)}
                      </p>
                    </div>
                    <DollarSign className="h-6 w-6 sm:h-8 sm:w-8 text-indigo-600" />
                  </div>
                </CardContent>
              </Card>
              <Card className="shadow-sm bg-green-600">
                <CardContent className="p-3 sm:p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-white">
                        Collected
                      </p>
                      <p className="text-lg sm:text-xl font-bold text-white">
                        {formatCurrency(statistics.total_collected)}
                      </p>
                    </div>
                    <TrendingUp className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                  </div>
                </CardContent>
              </Card>
              <Card className="shadow-sm bg-red-600">
                <CardContent className="p-3 sm:p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-white">
                        Pending
                      </p>
                      <p className="text-lg sm:text-xl font-bold text-white">
                        {formatCurrency(statistics.total_pending)}
                      </p>
                    </div>
                    <AlertCircle className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mt-4">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search by Name/ID..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-10 text-sm"
              />
            </div>

            {/* BASIC HTML SELECT FOR CLASSES - DEBUGGING */}
            <div>
              <label htmlFor="class-select" className="sr-only">
                Select Class
              </label>
              <select
                id="class-select"
                value={filters.class_name}
                onChange={handleHtmlSelectChange}
                className="w-full h-10 px-3 py-2 text-sm border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                disabled={isLoadingFilters}
              >
                <option value="">
                  {isLoadingFilters ? "Loading classes..." : "All Classes"}
                </option>
                {availableClasses.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
              {isLoadingFilters && (
                <p className="text-xs text-gray-500">
                  Loading class options...
                </p>
              )}
              {!isLoadingFilters && availableClasses.length === 0 && (
                <p className="text-xs text-red-500">No classes loaded.</p>
              )}
              {console.log(
                "FEE ALERTS PAGE - Rendering HTML select. Available classes:",
                availableClasses,
                "isLoadingFilters:",
                isLoadingFilters
              )}
            </div>

            {/* Status Dropdown (ShadCN Popover + Command) */}
            <Popover
              open={statusOpen}
              onOpenChange={(open) => {
                console.log(
                  "FEE ALERTS PAGE - Status Popover onOpenChange. New open state:",
                  open
                );
                setStatusOpen(open);
              }}
            >
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={statusOpen}
                  className="w-full justify-between text-sm truncate"
                >
                  {statusOptions.find((s) => s.value === filters.status)
                    ?.label || "All Statuses"}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                {console.log(
                  "FEE ALERTS PAGE - Rendering PopoverContent for Status."
                )}
                <Command>
                  <CommandInput placeholder="Search status..." />
                  <CommandList>
                    <CommandEmpty>No status options found.</CommandEmpty>
                    {statusOptions.map((option) => (
                      <CommandItem
                        key={option.value}
                        value={option.label} // For CMDK search
                        onSelect={() => {
                          handleFilterCriteriaChange("status", option.value);
                          setStatusOpen(false);
                        }}
                      >
                        <Check
                          className={`mr-2 h-4 w-4 ${
                            filters.status === option.value
                              ? "opacity-100"
                              : "opacity-0"
                          }`}
                        />
                        {option.label}
                      </CommandItem>
                    ))}
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>
        </header>

        <main className="flex-grow overflow-y-auto p-4 sm:p-6">
          {/* ... (student list, dialogs, etc. - unchanged) ... */}
          {isLoading && students.length === 0 ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-600"></div>
            </div>
          ) : !isLoading && students.length === 0 ? (
            <Card className="shadow-sm">
              <CardContent className="p-6 sm:p-8 text-center">
                <AlertCircle className="h-10 w-10 sm:h-12 sm:w-12 text-gray-400 mx-auto mb-3 sm:mb-4" />
                <h3 className="text-md sm:text-lg font-medium text-gray-700 mb-1">
                  No Fee Records Found
                </h3>
                <p className="text-sm text-gray-500">
                  Try adjusting your filters or check back later.
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              <ScrollArea className="h-[calc(100vh-390px)] sm:h-[calc(100vh-430px)]">
                {isLoading && (
                  <div className="absolute inset-0 bg-white bg-opacity-50 flex justify-center items-center z-10">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
                  {paginatedStudents.map((student) => (
                    <Card
                      key={student.student_id}
                      className="cursor-pointer hover:shadow-lg transition-shadow duration-200 ease-in-out shadow-sm"
                      onClick={() => setSelectedStudent(student)}
                    >
                      <CardHeader className="pb-2 sm:pb-3 pt-3 sm:pt-4 px-3 sm:px-4">
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="text-md sm:text-lg leading-tight">
                              {student.student_name}
                            </CardTitle>
                            <p className="text-xs sm:text-sm text-gray-500">
                              {student.student_id} • {student.class_name}
                            </p>
                          </div>
                          <Badge
                            variant="outline"
                            className={`${getStatusColor(
                              student.overall_status
                            )} text-xs px-1.5 py-0.5 sm:px-2 sm:py-1`}
                          >
                            {student.overall_status}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="px-3 sm:px-4 pb-3 sm:pb-4 pt-1 sm:pt-2">
                        <div className="space-y-1 text-xs sm:text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Total Fee:</span>
                            <span className="font-medium text-gray-700">
                              {formatCurrency(student.total_fee_amount)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Paid:</span>
                            <span className="font-medium text-green-600">
                              {formatCurrency(student.total_paid_amount)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Pending:</span>
                            <span className="font-medium text-red-600">
                              {formatCurrency(student.total_pending_amount)}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
              {totalPages > 1 && (
                <div className="flex justify-center items-center mt-4 sm:mt-6 space-x-2">
                  <Button
                    onClick={() => handlePageNavigation(filters.page - 1)}
                    disabled={filters.page <= 1 || isLoading}
                    variant="outline"
                    size="sm"
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-gray-700">
                    Page {filters.page} of {totalPages}
                  </span>
                  <Button
                    onClick={() => handlePageNavigation(filters.page + 1)}
                    disabled={filters.page >= totalPages || isLoading}
                    variant="outline"
                    size="sm"
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </main>

        {/* Dialogs (Student Details, Payment) - UPDATED WITH NEW ALERT BUTTON */}
        <Dialog
          open={!!selectedStudent}
          onOpenChange={(isOpen) => {
            if (!isOpen) setSelectedStudent(null);
          }}
        >
          <DialogContent className="max-w-lg sm:max-w-xl md:max-w-2xl max-h-[85vh] flex flex-col">
            <DialogHeader>
              <DialogTitle className="text-lg sm:text-xl">
                Fee Details: {selectedStudent?.student_name}
              </DialogTitle>
              {selectedStudent && (
                <DialogDescription className="text-sm">
                  ID: {selectedStudent.student_id} • Class:{" "}
                  {selectedStudent.class_name} • Status:{" "}
                  <Badge
                    variant="outline"
                    className={`${getStatusColor(
                      selectedStudent.overall_status
                    )} text-xs`}
                  >
                    {selectedStudent.overall_status}
                  </Badge>
                </DialogDescription>
              )}
            </DialogHeader>
            {selectedStudent && (
              <ScrollArea className="flex-grow pr-2 -mr-2">
                <div className="space-y-4 sm:space-y-5 py-2">
                  <div className="mt-2">
                    <h4 className="font-semibold text-md sm:text-lg mb-2 text-gray-700">
                      Term-wise Breakdown
                    </h4>
                    {selectedStudent.fees.length > 0 ? (
                      <div className="space-y-2 sm:space-y-3">
                        {selectedStudent.fees.map((fee) => (
                          <Card key={fee.id} className="shadow-sm">
                            <CardContent className="p-3 sm:p-4">
                              <div className="flex items-center justify-between mb-2">
                                <h5 className="font-semibold capitalize text-gray-700">
                                  {fee.term}
                                </h5>
                                <Badge
                                  variant="outline"
                                  className={`${getStatusColor(
                                    fee.pending === 0
                                      ? "Paid"
                                      : fee.paid === 0
                                      ? "Pending"
                                      : "Partially Paid"
                                  )} text-xs`}
                                >
                                  {fee.pending === 0
                                    ? "Paid"
                                    : fee.paid === 0
                                    ? "Pending"
                                    : "Partially Paid"}
                                </Badge>
                              </div>
                              <div className="grid grid-cols-3 gap-2 sm:gap-4 text-xs sm:text-sm">
                                <div>
                                  <span className="text-gray-500">Total:</span>
                                  <p className="font-medium text-gray-700">
                                    {formatCurrency(fee.totalfee)}
                                  </p>
                                </div>
                                <div>
                                  <span className="text-gray-500">Paid:</span>
                                  <p className="font-medium text-green-600">
                                    {formatCurrency(fee.paid)}
                                  </p>
                                </div>
                                <div>
                                  <span className="text-gray-500">
                                    Pending:
                                  </span>
                                  <p className="font-medium text-red-600">
                                    {formatCurrency(fee.pending)}
                                  </p>
                                </div>
                              </div>
                              {fee.pending > 0 && (
                                <Button
                                  size="sm"
                                  className="mt-2 sm:mt-3 text-xs"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedTermForPayment(fee.term);
                                    setPaymentAmount(String(fee.pending));
                                    setIsPaymentDialogOpen(true);
                                  }}
                                >
                                  <IndianRupee className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />{" "}
                                  Record Payment
                                </Button>
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">
                        No term-wise fee records available for this student.
                      </p>
                    )}
                  </div>
                  <Separator />
                  <div className="grid grid-cols-3 gap-2 sm:gap-4 text-center py-2">
                    <div>
                      <p className="text-xs sm:text-sm text-gray-500">
                        Overall Total
                      </p>
                      <p className="text-md sm:text-lg font-bold text-gray-800">
                        {formatCurrency(selectedStudent.total_fee_amount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm text-gray-500">
                        Overall Paid
                      </p>
                      <p className="text-md sm:text-lg font-bold text-green-600">
                        {formatCurrency(selectedStudent.total_paid_amount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm text-gray-500">
                        Overall Pending
                      </p>
                      <p className="text-md sm:text-lg font-bold text-red-600">
                        {formatCurrency(selectedStudent.total_pending_amount)}
                      </p>
                    </div>
                  </div>
                </div>
              </ScrollArea>
            )}
            <DialogFooter className="pt-4 border-t gap-2">
              {/* SEND ALERT BUTTON */}
              <Button
                variant="outline"
                onClick={handleSendStudentAlert}
                disabled={isSendingStudentAlert}
                className="bg-orange-50 hover:bg-orange-100 text-orange-700 border-orange-200"
              >
                <Bell className="h-4 w-4 mr-2" />
                {isSendingStudentAlert ? "Sending..." : "Send Fee Alert"}
              </Button>
              <Button
                variant="outline"
                onClick={() => setSelectedStudent(null)}
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Dialog
          open={isPaymentDialogOpen}
          onOpenChange={setIsPaymentDialogOpen}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg">Record Payment</DialogTitle>
              <DialogDescription>
                For {selectedStudent?.student_name} (Term:{" "}
                {selectedTermForPayment?.charAt(0).toUpperCase() +
                  selectedTermForPayment?.slice(1)}
                )
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div>
                <Label htmlFor="amount" className="text-sm">
                  Payment Amount (₹)
                </Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="Enter amount"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                variant="outline"
                onClick={() => {
                  setIsPaymentDialogOpen(false);
                  setPaymentAmount("");
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handlePayment}
                disabled={isLoading /* consider isPaymentLoading state */}
              >
                Record Payment
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
