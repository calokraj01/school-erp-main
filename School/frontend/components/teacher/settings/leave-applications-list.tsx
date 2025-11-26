"use client"

import { useState, useEffect, useCallback } from "react"
import LeaveService, { type LeaveApplication } from "@/lib/api/leave-service"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Eye, RefreshCw, AlertTriangle } from "lucide-react"
import { format, parseISO } from "date-fns"

// Helper function to determine badge variant based on status
const getStatusVariant = (status: LeaveApplication["status"]): "default" | "secondary" | "destructive" | "outline" => {
  switch (status) {
    case "approved":
      return "default" // Greenish in shadcn default theme
    case "declined":
      return "destructive" // Reddish
    case "applied":
      return "secondary" // Bluish/Grayish
    default:
      return "outline"
  }
}

// Helper function to determine text color based on status for better contrast with theme
const getStatusTextColor = (status: LeaveApplication["status"]): string => {
  switch (status) {
    case "approved":
      return "text-green-400"
    case "declined":
      return "text-red-400"
    case "applied":
      return "text-orange-400" // Using orange for applied as per your request
    default:
      return "text-gray-400"
  }
}

export default function LeaveApplicationsList() {
  const [applications, setApplications] = useState<LeaveApplication[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedApplication, setSelectedApplication] = useState<LeaveApplication | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const fetchApplications = useCallback(async (showLoadingToast = false) => {
    if (showLoadingToast) {
      toast.loading("Refreshing applications...", { id: "fetch-apps" })
    }
    setIsLoading(true)
    setError(null)
    try {
      const data = await LeaveService.getTeacherLeaveApplications()
      setApplications(data)
      if (showLoadingToast) {
        toast.success("Applications refreshed!", { id: "fetch-apps" })
      }
    } catch (err: any) {
      const errorMessage = err?.detail || err?.message || "Failed to fetch leave applications."
      setError(errorMessage)
      toast.error(errorMessage, { id: "fetch-apps" })
      console.error("Error fetching applications:", err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchApplications()
  }, [fetchApplications])

  const handleViewDetails = (app: LeaveApplication) => {
    setSelectedApplication(app)
    setIsModalOpen(true)
  }

  if (isLoading && applications.length === 0) {
    return (
      <div className="text-center py-10 text-gray-400">
        <RefreshCw className="mx-auto h-8 w-8 animate-spin mb-2" />
        Loading applications...
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-10 text-red-400 bg-red-500/10 p-4 rounded-md">
        <AlertTriangle className="mx-auto h-8 w-8 mb-2" />
        <p className="font-semibold">Error loading applications:</p>
        <p>{error}</p>
        <Button
          onClick={() => fetchApplications(true)}
          variant="outline"
          className="mt-4 text-white border-white hover:bg-white/10"
        >
          <RefreshCw className="mr-2 h-4 w-4" /> Try Again
        </Button>
      </div>
    )
  }

  if (applications.length === 0) {
    return (
      <div className="text-center py-10 text-gray-400">
        <p>You have not made any leave applications yet.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end mb-4">
        <Button
          onClick={() => fetchApplications(true)}
          variant="outline"
          size="sm"
          className="text-gray-300 border-gray-500 hover:bg-gray-700 hover:text-white"
        >
          <RefreshCw className="mr-2 h-4 w-4" /> Refresh List
        </Button>
      </div>
      {applications.map((app) => (
        <div
          key={app.id}
          className="bg-[#252525] p-4 rounded-lg shadow-md flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
        >
          <div className="flex-grow">
            <p className="text-sm text-gray-400">Applied on: {format(parseISO(app.applieddate), "PPP")}</p>
            <h3 className="text-lg font-semibold text-white">
              {app.numberofdays} day{app.numberofdays > 1 ? "s" : ""} leave
            </h3>
            <p className="text-sm text-gray-300">
              From: {format(parseISO(app.fromdate), "PPP")} To: {format(parseISO(app.todate), "PPP")}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 mt-2 sm:mt-0">
            <Badge
              variant={getStatusVariant(app.status)}
              className={`capitalize px-3 py-1 text-sm ${getStatusTextColor(app.status)} border ${
                app.status === "applied"
                  ? "border-orange-500/50 bg-orange-500/10"
                  : app.status === "approved"
                    ? "border-green-500/50 bg-green-500/10"
                    : app.status === "declined"
                      ? "border-red-500/50 bg-red-500/10"
                      : "border-gray-500/50"
              }`}
            >
              {app.status}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleViewDetails(app)}
              className="text-gray-300 border-gray-500 hover:bg-gray-700 hover:text-white"
            >
              <Eye className="mr-2 h-4 w-4" /> View Details
            </Button>
          </div>
        </div>
      ))}

      {selectedApplication && (
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="bg-[#1e1e1e] border-[#333] text-white max-w-lg w-full">
            <DialogHeader>
              <DialogTitle className="text-xl text-[#c33a62]">Leave Application Details</DialogTitle>
              <DialogDescription className="text-gray-400 pt-1">
                Application ID: {selectedApplication.id}
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh] pr-3">
              <div className="space-y-3 py-4 text-sm">
                <div className="grid grid-cols-3 gap-2">
                  <strong className="text-gray-400 col-span-1">Applied Date:</strong>
                  <span className="col-span-2">{format(parseISO(selectedApplication.applieddate), "PPP")}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <strong className="text-gray-400 col-span-1">From Date:</strong>
                  <span className="col-span-2">{format(parseISO(selectedApplication.fromdate), "PPP")}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <strong className="text-gray-400 col-span-1">To Date:</strong>
                  <span className="col-span-2">{format(parseISO(selectedApplication.todate), "PPP")}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <strong className="text-gray-400 col-span-1">Number of Days:</strong>
                  <span className="col-span-2">{selectedApplication.numberofdays}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 items-center">
                  <strong className="text-gray-400 col-span-1">Status:</strong>
                  <Badge
                    variant={getStatusVariant(selectedApplication.status)}
                    className={`capitalize px-2 py-0.5 text-xs ${getStatusTextColor(selectedApplication.status)} border ${
                      selectedApplication.status === "applied"
                        ? "border-orange-500/50 bg-orange-500/10"
                        : selectedApplication.status === "approved"
                          ? "border-green-500/50 bg-green-500/10"
                          : selectedApplication.status === "declined"
                            ? "border-red-500/50 bg-red-500/10"
                            : "border-gray-500/50"
                    }`}
                  >
                    {selectedApplication.status}
                  </Badge>
                </div>
                <div>
                  <strong className="text-gray-400 block mb-1">Reason:</strong>
                  <p className="bg-[#252525] p-3 rounded-md border border-[#444] whitespace-pre-wrap">
                    {selectedApplication.detaileddescription}
                  </p>
                </div>
                {selectedApplication.response && (
                  <div>
                    <strong className="text-gray-400 block mb-1">Management Response:</strong>
                    <p className="bg-[#252525] p-3 rounded-md border border-[#444] whitespace-pre-wrap">
                      {selectedApplication.response}
                    </p>
                  </div>
                )}
                {!selectedApplication.response && selectedApplication.status !== "applied" && (
                  <div>
                    <strong className="text-gray-400 block mb-1">Management Response:</strong>
                    <p className="bg-[#252525] p-3 rounded-md border border-[#444] text-gray-500 italic">
                      No response provided.
                    </p>
                  </div>
                )}
              </div>
            </ScrollArea>
            <DialogFooter className="mt-2">
              <DialogClose asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="text-gray-300 border-gray-500 hover:bg-gray-700 hover:text-white"
                >
                  Close
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
