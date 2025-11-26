"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Search,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  User,
  Calendar,
  FileText,
  RefreshCw,
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { format, parseISO } from "date-fns";
import DirectorLeaveService, {
  type DirectorLeaveApplication,
  type TeacherDetailsWithStats,
} from "@/lib/api/director-leave-service";

export default function LeaveManagementPage() {
  const { toast } = useToast();
  const [applications, setApplications] = useState<DirectorLeaveApplication[]>(
    []
  );
  const [filteredApplications, setFilteredApplications] = useState<
    DirectorLeaveApplication[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedApplication, setSelectedApplication] =
    useState<DirectorLeaveApplication | null>(null);
  const [teacherDetails, setTeacherDetails] =
    useState<TeacherDetailsWithStats | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);
  const [approvalAction, setApprovalAction] = useState<
    "approve" | "decline" | null
  >(null);
  const [responseText, setResponseText] = useState("");
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    fetchLeaveApplications();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredApplications(applications);
    } else {
      const filtered = applications.filter(
        (app) =>
          app.teacher_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          app.teacher_subject
            .toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          app.detaileddescription
            .toLowerCase()
            .includes(searchQuery.toLowerCase())
      );
      setFilteredApplications(filtered);
    }
  }, [searchQuery, applications]);

  const fetchLeaveApplications = async () => {
    try {
      setIsLoading(true);
      const data = await DirectorLeaveService.getAllLeaveApplications();
      console.log("Fetched applications:", data); // Debug log
      setApplications(data);
      setFilteredApplications(data);
    } catch (error: any) {
      console.error("Error fetching leave applications:", error);
      toast({
        title: "Error",
        description:
          error?.message ||
          "Failed to fetch leave applications. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTeacherDetails = async (teacherId: string) => {
    try {
      console.log("Fetching teacher details for:", teacherId); // Debug log
      const details = await DirectorLeaveService.getTeacherDetailsWithStats(
        teacherId
      );
      console.log("Teacher details:", details); // Debug log
      setTeacherDetails(details);
    } catch (error: any) {
      console.error("Error fetching teacher details:", error);
      toast({
        title: "Error",
        description: error?.message || "Failed to fetch teacher details.",
      });
    }
  };

  const handleShowDetails = async (application: DirectorLeaveApplication) => {
    setSelectedApplication(application);
    await fetchTeacherDetails(application.teacherid);
    setIsDetailsModalOpen(true);
  };

  const handleApprovalAction = (
    application: DirectorLeaveApplication,
    action: "approve" | "decline"
  ) => {
    setSelectedApplication(application);
    setApprovalAction(action);
    setResponseText("");
    setIsApprovalModalOpen(true);
    setShowConfirmation(false);
  };

  const handleSubmitApproval = () => {
    setShowConfirmation(true);
  };

  const handleConfirmApproval = async () => {
    if (!selectedApplication || !approvalAction) return;

    try {
      setIsUpdating(true);

      await DirectorLeaveService.updateLeaveApplicationStatus(
        selectedApplication.id,
        {
          status: approvalAction === "approve" ? "approved" : "declined",
          response: responseText || undefined,
        }
      );

      // Update local state
      const updatedApplications = applications.map((app) =>
        app.id === selectedApplication.id
          ? {
              ...app,
              status:
                approvalAction === "approve"
                  ? ("approved" as const)
                  : ("declined" as const),
              response: responseText || null,
            }
          : app
      );

      setApplications(updatedApplications);
      setFilteredApplications(updatedApplications);

      toast({
        title: "Success",
        description: `Leave application ${
          approvalAction === "approve" ? "approved" : "declined"
        } successfully.`,
      });

      setIsApprovalModalOpen(false);
      setShowConfirmation(false);
      setSelectedApplication(null);
      setApprovalAction(null);
      setResponseText("");
    } catch (error: any) {
      console.error("Error updating leave application:", error);
      toast({
        title: "Error",
        description:
          error?.message ||
          "Failed to update leave application. Please try again.",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "applied":
        return (
          <Badge className="bg-yellow-500 hover:bg-yellow-600">Pending</Badge>
        );
      case "approved":
        return (
          <Badge className="bg-green-500 hover:bg-green-600">Approved</Badge>
        );
      case "declined":
        return <Badge className="bg-red-500 hover:bg-red-600">Declined</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return format(parseISO(dateString), "MMM dd, yyyy");
    } catch {
      return "Invalid Date";
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[calc(100vh-100px)]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Leave Management</h1>
          <p className="text-gray-400 mt-1">
            Review and manage teacher leave applications
          </p>
        </div>
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2 md:gap-4 w-full md:w-auto">
          <Button
            onClick={fetchLeaveApplications}
            variant="outline"
            size="sm"
            className="w-full md:w-auto text-black border-gray-500 hover:bg-gray-700 hover:text-white"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <div className="relative w-full md:w-auto">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search applications..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-full md:w-64 bg-gray-800 border-gray-700 text-white"
            />
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-3">
        <Card
          className="bg-gradient-to-r from-blue-600 to-blue-700 border-0"
          style={{
            maxHeight: "90px",
            minHeight: "70px",
            overflow: "hidden",
            paddingTop: "17px",
          }}
        >
          <CardContent className="h-full">
            <div className="flex items-center justify-between h-full">
              <div>
                <p className="text-blue-100 text-xs font-medium mb-0.5">
                  Total Applications
                </p>
                <p className="text-2xl font-bold text-white leading-tight">
                  {filteredApplications.length}
                </p>
              </div>
              <FileText className="h-6 w-6 text-blue-200" />
            </div>
          </CardContent>
        </Card>
        <Card
          className="bg-gradient-to-r from-yellow-600 to-yellow-700 border-0"
          style={{
            maxHeight: "90px",
            minHeight: "70px",
            overflow: "hidden",
            paddingTop: "17px",
          }}
        >
          <CardContent className="h-full">
            <div className="flex items-center justify-between h-full">
              <div>
                <p className="text-yellow-100 text-xs font-medium mb-0.5">
                  Pending
                </p>
                <p className="text-2xl font-bold text-white leading-tight">
                  {
                    filteredApplications.filter(
                      (app) => app.status === "applied"
                    ).length
                  }
                </p>
              </div>
              <Clock className="h-6 w-6 text-yellow-200" />
            </div>
          </CardContent>
        </Card>
        <Card
          className="bg-gradient-to-r from-green-600 to-green-700 border-0"
          style={{
            maxHeight: "90px",
            minHeight: "70px",
            overflow: "hidden",
            paddingTop: "17px",
          }}
        >
          <CardContent className="h-full">
            <div className="flex items-center justify-between h-full">
              <div>
                <p className="text-green-100 text-xs font-medium mb-0.5">
                  Approved
                </p>
                <p className="text-2xl font-bold text-white leading-tight">
                  {
                    filteredApplications.filter(
                      (app) => app.status === "approved"
                    ).length
                  }
                </p>
              </div>
              <CheckCircle className="h-6 w-6 text-green-200" />
            </div>
          </CardContent>
        </Card>
        <Card
          className="bg-gradient-to-r from-red-600 to-red-700 border-0"
          style={{
            maxHeight: "90px",
            minHeight: "70px",
            overflow: "hidden",
            paddingTop: "17px",
          }}
        >
          <CardContent className="h-full">
            <div className="flex items-center justify-between h-full">
              <div>
                <p className="text-red-100 text-xs font-medium mb-0.5">
                  Declined
                </p>
                <p className="text-2xl font-bold text-white leading-tight">
                  {
                    filteredApplications.filter(
                      (app) => app.status === "declined"
                    ).length
                  }
                </p>
              </div>
              <XCircle className="h-6 w-6 text-red-200" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Applications List */}
      <Card
        className="bg-gray-900 border-gray-700"
        style={{ maxHeight: "420px", minHeight: "220px", overflow: "hidden" }}
      >
        <CardHeader>
          <CardTitle className="text-white">Leave Applications</CardTitle>
        </CardHeader>
        <CardContent
          className="p-2 md:p-3 lg:p-4 xl:p-4 h-full"
          style={{ maxHeight: "340px", overflowY: "auto" }}
        >
          <div className="space-y-2">
            {filteredApplications.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <p className="text-base">No leave applications found</p>
                <p className="text-xs">
                  Try adjusting your search criteria or refresh the data
                </p>
              </div>
            ) : (
              filteredApplications.map((application) => (
                <div
                  key={application.id}
                  className="flex flex-col lg:flex-row lg:items-center justify-between p-3 md:p-4 bg-gray-800 rounded-lg hover:bg-gray-750 transition-colors gap-2"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-white text-base">
                        {application.teacher_name}
                      </h3>
                      {getStatusBadge(application.status)}
                    </div>
                    <p className="text-gray-300 mb-1 text-xs">
                      {application.teacher_subject} Teacher
                    </p>
                    <p className="text-xs text-gray-400 mb-1">
                      <Calendar className="inline h-3 w-3 mr-1" />
                      {formatDate(application.fromdate)} -{" "}
                      {formatDate(application.todate)} (
                      {application.numberofdays} day
                      {application.numberofdays > 1 ? "s" : ""})
                    </p>
                    <p className="text-xs text-gray-400">
                      Applied: {formatDate(application.applieddate)}
                    </p>
                    <p className="text-xs text-gray-300 mt-1 line-clamp-2">
                      {application.detaileddescription}
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 mt-2 lg:mt-0 lg:ml-2 w-full sm:w-auto items-stretch">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleShowDetails(application)}
                      className="text-blue-400 border-blue-400 hover:bg-blue-400 hover:text-white w-full sm:w-auto"
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      Show Details
                    </Button>
                    {application.status === "applied" && (
                      <>
                        <Button
                          size="sm"
                          onClick={() =>
                            handleApprovalAction(application, "approve")
                          }
                          className="bg-green-600 hover:bg-green-700 text-white w-full sm:w-auto"
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          onClick={() =>
                            handleApprovalAction(application, "decline")
                          }
                          className="bg-red-600 hover:bg-red-700 text-white w-full sm:w-auto"
                        >
                          <XCircle className="h-4 w-4 mr-2" />
                          Decline
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Teacher Details Modal */}
      <Dialog open={isDetailsModalOpen} onOpenChange={setIsDetailsModalOpen}>
        <DialogContent className="bg-gray-900 border-gray-700 text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl">
              Teacher Details & Leave Application
            </DialogTitle>
          </DialogHeader>
          {selectedApplication && teacherDetails && (
            <div className="space-y-6">
              {/* Teacher Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="bg-gray-800 border-gray-700">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg text-white flex items-center">
                      <User className="h-5 w-5 mr-2" />
                      Teacher Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-sm text-gray-400">Name</p>
                      <p className="text-white font-medium">
                        {teacherDetails.name}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Subject</p>
                      <p className="text-white">{teacherDetails.subject}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Email</p>
                      <p className="text-white">{teacherDetails.email}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Phone</p>
                      <p className="text-white">{teacherDetails.phone}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Joining Year</p>
                      <p className="text-white">{teacherDetails.joiningyear}</p>
                    </div>
                    {teacherDetails.classteacherofsection && (
                      <div>
                        <p className="text-sm text-gray-400">
                          Class Teacher Of
                        </p>
                        <p className="text-white">
                          {teacherDetails.classteacherofsection}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card className="bg-gray-800 border-gray-700">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg text-white">
                      Attendance & Leave Stats
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-sm text-gray-400">
                        Current Attendance
                      </p>
                      <p className="text-white font-medium">
                        {teacherDetails.attendance_percentage}%
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">
                        Total Leaves Taken (This Year)
                      </p>
                      <p className="text-white">
                        {teacherDetails.total_leaves_taken} days
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Leave Status</p>
                      <div className="flex items-center gap-2">
                        {teacherDetails.attendance_percentage >= 95 ? (
                          <Badge className="bg-green-500">Excellent</Badge>
                        ) : teacherDetails.attendance_percentage >= 90 ? (
                          <Badge className="bg-yellow-500">Good</Badge>
                        ) : (
                          <Badge className="bg-red-500">Needs Attention</Badge>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Leave Application Details */}
              <Card className="bg-gray-800 border-gray-700">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg text-white">
                    Leave Application Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-gray-400">From Date</p>
                      <p className="text-white">
                        {formatDate(selectedApplication.fromdate)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">To Date</p>
                      <p className="text-white">
                        {formatDate(selectedApplication.todate)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Duration</p>
                      <p className="text-white">
                        {selectedApplication.numberofdays} day
                        {selectedApplication.numberofdays > 1 ? "s" : ""}
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400 mb-2">
                      Reason for Leave
                    </p>
                    <p className="text-white bg-gray-700 p-3 rounded-md">
                      {selectedApplication.detaileddescription}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Application Status</p>
                    <div className="mt-1">
                      {getStatusBadge(selectedApplication.status)}
                    </div>
                  </div>
                  {selectedApplication.response && (
                    <div>
                      <p className="text-sm text-gray-400 mb-2">
                        Management Response
                      </p>
                      <p className="text-white bg-gray-700 p-3 rounded-md">
                        {selectedApplication.response}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Approval Modal */}
      <Dialog open={isApprovalModalOpen} onOpenChange={setIsApprovalModalOpen}>
        <DialogContent className="bg-gray-900 border-gray-700 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl">
              {approvalAction === "approve" ? "Approve" : "Decline"} Leave
              Application
            </DialogTitle>
          </DialogHeader>
          {selectedApplication && (
            <div className="space-y-4">
              <div className="bg-gray-800 p-4 rounded-lg">
                <p className="text-white font-medium">
                  {selectedApplication.teacher_name}
                </p>
                <p className="text-gray-400 text-sm">
                  {formatDate(selectedApplication.fromdate)} -{" "}
                  {formatDate(selectedApplication.todate)} (
                  {selectedApplication.numberofdays} day
                  {selectedApplication.numberofdays > 1 ? "s" : ""})
                </p>
              </div>
              <div>
                <label className="text-sm text-gray-400 block mb-2">
                  Response Message{" "}
                  {approvalAction === "decline" ? "(Required)" : "(Optional)"}
                </label>
                <Textarea
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  placeholder={
                    approvalAction === "approve"
                      ? "Add any comments or instructions..."
                      : "Please provide a reason for declining this application..."
                  }
                  className="bg-gray-800 border-gray-700 text-white"
                  rows={4}
                />
              </div>
              {!showConfirmation ? (
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setIsApprovalModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSubmitApproval}
                    disabled={
                      approvalAction === "decline" && !responseText.trim()
                    }
                    className={
                      approvalAction === "approve"
                        ? "bg-green-600 hover:bg-green-700"
                        : "bg-red-600 hover:bg-red-700"
                    }
                  >
                    {approvalAction === "approve" ? "Approve" : "Decline"}{" "}
                    Application
                  </Button>
                </DialogFooter>
              ) : (
                <div className="space-y-4">
                  <div className="bg-yellow-900 border border-yellow-600 p-4 rounded-lg">
                    <p className="text-yellow-200 font-medium">
                      Confirmation Required
                    </p>
                    <p className="text-yellow-100 text-sm mt-1">
                      Are you sure you want to {approvalAction} this leave
                      application? This action cannot be undone.
                    </p>
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setShowConfirmation(false)}
                      disabled={isUpdating}
                    >
                      Go Back
                    </Button>
                    <Button
                      onClick={handleConfirmApproval}
                      disabled={isUpdating}
                      className={
                        approvalAction === "approve"
                          ? "bg-green-600 hover:bg-green-700"
                          : "bg-red-600 hover:bg-red-700"
                      }
                    >
                      {isUpdating
                        ? "Processing..."
                        : `Confirm ${
                            approvalAction === "approve"
                              ? "Approval"
                              : "Decline"
                          }`}
                    </Button>
                  </DialogFooter>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
