"use client";

import type React from "react";
import { useState, useEffect, useCallback, Fragment } from "react";
import {
  Search,
  Download,
  Edit3,
  Trash2,
  ChevronDown,
  ChevronRight,
  FileText,
  UserPlus,
  Users,
  Briefcase,
  Mail,
  Phone,
  CalendarDays,
  KeyRound,
  Lock,
  User,
  GraduationCap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import saveAs from "file-saver";

import TeacherService, { type TeacherProfile } from "@/lib/api/teacher-service";
import { generateTeacherPdfReport } from "@/lib/utils/pdf-generator";

import AddTeacherModal from "@/components/management/teachers/add-teacher-modal";
import EditTeacherModal from "@/components/management/teachers/edit-teacher-modal";
import DeleteTeacherConfirmationDialog from "@/components/management/teachers/delete-teacher-confirmation-dialog";
import ResetTeacherPasswordModal from "@/components/management/teachers/reset-teacher-password-modal";

const ITEMS_PER_PAGE = 10000;

interface TableHeader {
  key: keyof TeacherProfile | "actions" | "avatar";
  label: string;
  icon?: React.ElementType;
  minWidth?: string;
}

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState("");
  const [currentSearchQuery, setCurrentSearchQuery] = useState("");

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [teacherToEdit, setTeacherToEdit] = useState<TeacherProfile | null>(
    null
  );
  const [teacherToDelete, setTeacherToDelete] = useState<TeacherProfile | null>(
    null
  );
  const [teacherToResetPassword, setTeacherToResetPassword] =
    useState<TeacherProfile | null>(null);

  const [expandedTeacherId, setExpandedTeacherId] = useState<string | null>(
    null
  );

  const [sortField, setSortField] = useState<keyof TeacherProfile>("teacherid");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const fetchTeachers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await TeacherService.getTeachersList(
        currentSearchQuery,
        0,
        ITEMS_PER_PAGE,
        sortField,
        sortDirection
      );
      setTeachers(data);
    } catch (err) {
      console.error("Failed to fetch teachers:", err);
      setError("Failed to load teachers. Please try again.");
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not fetch teachers.",
      });
    } finally {
      setIsLoading(false);
    }
  }, [currentSearchQuery, sortField, sortDirection, toast]);

  useEffect(() => {
    fetchTeachers();
  }, [fetchTeachers]);

  const handleSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setSearchQuery(e.target.value);
  const handleApplyFilters = () => setCurrentSearchQuery(searchQuery);
  const handleSort = (field: keyof TeacherProfile) => {
    if (sortField === field)
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const handleAddTeacherSuccess = (newTeacher: TeacherProfile) => {
    fetchTeachers();
    setIsAddModalOpen(false);
    toast({
      title: "Success",
      description: "Teacher added successfully.",
      className: "bg-green-500 text-white",
    });
  };

  const handleEditTeacherSuccess = (updatedTeacher: TeacherProfile) => {
    fetchTeachers();
    setTeacherToEdit(null);
    toast({
      title: "Success",
      description: "Teacher details updated successfully.",
      className: "bg-green-500 text-white",
    });
  };

  const handleDeleteTeacher = async () => {
    if (!teacherToDelete) return;
    setIsLoading(true);
    try {
      await TeacherService.deleteTeacher(teacherToDelete.teacherid);
      fetchTeachers();
      toast({
        title: "Success",
        description: `Teacher ${teacherToDelete.name} deleted successfully.`,
        className: "bg-red-500 text-white",
      });
    } catch (err) {
      console.error("Failed to delete teacher:", err);
      toast({
        variant: "destructive",
        title: "Error",
        description: `Could not delete teacher ${teacherToDelete.name}.`,
      });
    } finally {
      setTeacherToDelete(null);
      setIsLoading(false);
    }
  };

  const handleResetPasswordSuccess = () => {
    setTeacherToResetPassword(null);
  };

  const handleDownloadListCSV = async () => {
    setIsLoading(true);
    try {
      const blob = await TeacherService.downloadTeachersCSV(currentSearchQuery);
      saveAs(
        blob,
        `teachers_list_${new Date().toISOString().split("T")[0]}.csv`
      );
      toast({
        title: "Success",
        description: "Teacher list CSV download started.",
        className: "bg-blue-500 text-white",
      });
    } catch (err) {
      console.error("Failed to download teacher list CSV:", err);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not download teacher list CSV.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadTeacherPdf = async (teacher: TeacherProfile) => {
    setIsLoading(true);
    try {
      await generateTeacherPdfReport(teacher);
      toast({
        title: "Success",
        description: `PDF report for ${teacher.name} generated successfully.`,
        className: "bg-green-500 text-white",
      });
    } catch (error) {
      console.error(
        `Failed to download PDF for teacher ${teacher.name}:`,
        error
      );
      toast({
        variant: "destructive",
        title: "Error",
        description: `Failed to download PDF report for ${teacher.name}.`,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const toggleExpandActions = (teacherId: string) =>
    setExpandedTeacherId((prev) => (prev === teacherId ? null : teacherId));

  const tableHeaders: TableHeader[] = [
    {
      key: "teacherid",
      label: "Teacher ID",
      icon: KeyRound,
      minWidth: "120px",
    },
    { key: "avatar", label: "", minWidth: "60px" },
    { key: "name", label: "Name", icon: Users, minWidth: "200px" },
    { key: "gender", label: "Gender", minWidth: "80px" },
    { key: "subject", label: "Subject", icon: Briefcase, minWidth: "150px" },
    { key: "classteacherofsection", label: "Class Teacher", minWidth: "120px" },
    {
      key: "joiningyear",
      label: "Joined",
      icon: CalendarDays,
      minWidth: "100px",
    },
    { key: "email", label: "Email", icon: Mail, minWidth: "220px" },
    { key: "phone", label: "Phone", icon: Phone, minWidth: "120px" },
    { key: "actions", label: "Actions", minWidth: "80px" },
  ];

  const getInitials = (name: string) => {
    if (!name) return "";
    const parts = name.split(" ");
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + (parts[parts.length - 1][0] || "")).toUpperCase();
  };

  // Calculate statistics
  const totalTeachers = teachers.length;
  const maleTeachers = teachers.filter(
    (t) => t.gender?.toLowerCase() === "male"
  ).length;
  const femaleTeachers = teachers.filter(
    (t) => t.gender?.toLowerCase() === "female"
  ).length;
  const uniqueSubjects = new Set(teachers.map((t) => t.subject).filter(Boolean))
    .size;

  return (
    <div className="p-4 xl:p-6 space-y-4 xl:space-y-6 max-w-full overflow-hidden teachers-main-content">
      {/* Mobile Statistics Cards - Only visible on small screens */}
      <div className="block lg:hidden space-y-4">
        <div className="ml-11">
          <h1 className="text-2xl font-bold text-white">Teachers Management</h1>
          <p className="text-gray-400 text-sm">
            Manage teaching staff and their information
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Card className="bg-blue-600 border-blue-500">
            <CardContent className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-xs font-medium">
                    Total Teachers
                  </p>
                  <p className="text-lg font-bold text-white">
                    {totalTeachers}
                  </p>
                </div>
                <Users className="h-6 w-6 text-blue-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-green-600 border-green-500">
            <CardContent className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-xs font-medium">Male</p>
                  <p className="text-lg font-bold text-white">{maleTeachers}</p>
                </div>
                <User className="h-6 w-6 text-green-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-pink-600 border-pink-500">
            <CardContent className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-pink-100 text-xs font-medium">Female</p>
                  <p className="text-lg font-bold text-white">
                    {femaleTeachers}
                  </p>
                </div>
                <User className="h-6 w-6 text-pink-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-purple-600 border-purple-500">
            <CardContent className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100 text-xs font-medium">
                    Subjects
                  </p>
                  <p className="text-lg font-bold text-white">
                    {uniqueSubjects}
                  </p>
                </div>
                <GraduationCap className="h-6 w-6 text-purple-200" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Header and Controls */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-2 mb-2">
        <div>
          <h1 className="text-2xl font-bold text-white hidden lg:block">
            Teachers Management
          </h1>
          <p className="text-gray-400 mt-0.5 hidden lg:block">
            Total Teachers:{" "}
            {isLoading && !teachers.length ? "Loading..." : teachers.length}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row w-full lg:w-auto items-stretch sm:items-center gap-2 sm:gap-2 mt-2 lg:mt-0">
          <div className="relative w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search teachers..."
              value={searchQuery}
              onChange={handleSearchInputChange}
              className="pl-10 w-full sm:w-56 bg-gray-800 border-gray-700 text-white"
              onKeyPress={(e) => e.key === "Enter" && handleApplyFilters()}
            />
          </div>
          <Button
            onClick={handleApplyFilters}
            className="w-full sm:w-auto bg-teal-600 hover:bg-teal-700 text-white"
            disabled={isLoading}
          >
            Search
          </Button>
          <Button
            onClick={handleDownloadListCSV}
            className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white"
            disabled={isLoading}
          >
            <Download className="h-4 w-4 mr-2" />
            List (CSV)
          </Button>
        </div>
      </div>

      {/* Mobile Card Directory - Only visible on small screens */}
      <div className="block lg:hidden">
        <Card className="bg-gray-800 border-gray-700">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-white">
              Teaching Staff Directory
            </CardTitle>
            <Button
              onClick={() => setIsAddModalOpen(true)}
              className="bg-green-600 hover:bg-green-700 text-white ml-2"
              disabled={isLoading}
              size="sm"
            >
              <UserPlus className="h-4 w-4 mr-1" />
              Add Teacher
            </Button>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {isLoading && teachers.length === 0 ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="bg-gray-700 rounded-lg p-4 animate-pulse"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gray-600 rounded-full"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-600 rounded w-3/4"></div>
                        <div className="h-3 bg-gray-600 rounded w-1/2"></div>
                      </div>
                    </div>
                  </div>
                ))
              ) : error ? (
                <div className="text-center py-8 text-red-400">{error}</div>
              ) : teachers.length === 0 && !isLoading ? (
                <div className="text-center py-8 text-gray-400">
                  No teachers found.
                </div>
              ) : (
                teachers.map((teacher) => (
                  <div
                    key={teacher.teacherid}
                    className="bg-gray-700 rounded-lg p-4 hover:bg-gray-650 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-teal-600 rounded-full flex items-center justify-center text-white font-semibold">
                          {getInitials(teacher.name)}
                        </div>
                        <div>
                          <h3 className="font-semibold text-white">
                            {teacher.name}
                          </h3>
                          <p className="text-sm text-gray-400">
                            {teacher.teacherid}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-gray-400">Subject:</span>
                        <span className="ml-1 text-white">
                          {teacher.subject || "N/A"}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400">Gender:</span>
                        <span className="ml-1 text-white">
                          {teacher.gender || "N/A"}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400">Class Teacher:</span>
                        <span className="ml-1 text-white">
                          {teacher.classteacherofsection || "N/A"}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400">Joined:</span>
                        <span className="ml-1 text-white">
                          {teacher.joiningyear || "N/A"}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 space-y-2">
                      {teacher.email && (
                        <div className="flex items-center space-x-2 text-sm">
                          <Mail className="h-4 w-4 text-gray-400" />
                          <span className="text-gray-300">{teacher.email}</span>
                        </div>
                      )}
                      {teacher.phone && (
                        <div className="flex items-center space-x-2 text-sm">
                          <Phone className="h-4 w-4 text-gray-400" />
                          <span className="text-gray-300">{teacher.phone}</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        {teacher.subject && (
                          <Badge
                            variant="secondary"
                            className="bg-blue-900 text-blue-300 border-blue-700"
                          >
                            {teacher.subject}
                          </Badge>
                        )}
                        {teacher.classteacherofsection && (
                          <Badge
                            variant="outline"
                            className="border-green-600 text-green-300"
                          >
                            Class Teacher
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center space-x-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setTeacherToEdit(teacher)}
                          className="h-8 w-8 p-0 text-gray-400 hover:text-yellow-400 hover:bg-gray-600"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setTeacherToResetPassword(teacher)}
                          className="h-8 w-8 p-0 text-gray-400 hover:text-purple-400 hover:bg-gray-600"
                        >
                          <Lock className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setTeacherToDelete(teacher)}
                          className="h-8 w-8 p-0 text-gray-400 hover:text-red-400 hover:bg-gray-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDownloadTeacherPdf(teacher)}
                          className="h-8 w-8 p-0 text-gray-400 hover:text-green-400 hover:bg-gray-600"
                        >
                          <FileText className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Desktop Table - Only visible on large screens with responsive width */}
      <div className="hidden lg:block w-full">
        <Card className="bg-gray-900 border-gray-700 w-full max-w-full">
          <CardHeader className="px-1 py-1 lg:px-2 lg:py-2 flex flex-row items-center justify-between">
            <CardTitle className="text-xl font-semibold text-white">
              Teaching Staff Directory
            </CardTitle>
            <Button
              onClick={() => setIsAddModalOpen(true)}
              className="bg-green-600 hover:bg-green-700 text-white ml-4"
              disabled={isLoading}
            >
              <UserPlus className="h-4 w-4 mr-2" />
              Add Teacher
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto w-full">
              <div className="max-h-[415px] overflow-y-auto">
                {isLoading && teachers.length === 0 ? (
                  <div className="w-full h-full flex items-center justify-center py-12">
                    <p className="text-gray-400 text-lg">Loading teachers...</p>
                  </div>
                ) : error ? (
                  <div className="p-4 text-center text-red-400">{error}</div>
                ) : teachers.length === 0 && !isLoading ? (
                  <div className="p-4 text-center text-gray-400">
                    No teachers found.
                  </div>
                ) : (
                  <table className="w-full min-w-[450px] border-collapse text-white text-xs">
                    <colgroup>
                      {tableHeaders.map((h) => (
                        <col key={h.key} style={{ width: h.minWidth }} />
                      ))}
                    </colgroup>
                    <thead className="sticky top-0 bg-gray-800 z-10">
                      <tr>
                        {tableHeaders.map((header) => (
                          <th
                            key={header.key}
                            className="px-1 py-0.5 text-left font-medium text-gray-400 uppercase tracking-wider border-b border-gray-700 cursor-pointer hover:bg-gray-700 text-xs"
                            onClick={() =>
                              header.key !== "actions" &&
                              header.key !== "avatar" &&
                              handleSort(header.key as keyof TeacherProfile)
                            }
                          >
                            <div className="flex items-center truncate">
                              {header.icon && (
                                <header.icon className="h-4 w-4 mr-1.5 shrink-0" />
                              )}
                              <span className="truncate">{header.label}</span>
                              {sortField === header.key && (
                                <ChevronDown
                                  className={`ml-1 h-4 w-4 shrink-0 transform ${
                                    sortDirection === "desc" ? "rotate-180" : ""
                                  }`}
                                />
                              )}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                      {teachers.map((teacher, i) => (
                        <Fragment key={teacher.teacherid}>
                          <tr
                            className={cn(
                              "hover:bg-gray-750 transition-colors",
                              i % 2 === 0 ? "bg-gray-850" : "bg-gray-800"
                            )}
                          >
                            {tableHeaders.map((header) => {
                              if (header.key === "actions")
                                return (
                                  <td
                                    key={header.key}
                                    className="p-2.5 text-center"
                                  >
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="p-1 h-auto hover:bg-gray-600"
                                      onClick={() =>
                                        toggleExpandActions(teacher.teacherid)
                                      }
                                      disabled={isLoading}
                                    >
                                      {expandedTeacherId ===
                                      teacher.teacherid ? (
                                        <ChevronDown className="h-5 w-5 text-teal-400" />
                                      ) : (
                                        <ChevronRight className="h-5 w-5 text-gray-400" />
                                      )}
                                    </Button>
                                  </td>
                                );
                              if (header.key === "avatar")
                                return (
                                  <td key={header.key} className="p-2.5">
                                    <div className="w-9 h-9 rounded-md bg-teal-600 flex items-center justify-center text-sm font-semibold text-white shrink-0">
                                      {getInitials(teacher.name)}
                                    </div>
                                  </td>
                                );
                              const value =
                                teacher[header.key as keyof TeacherProfile];
                              return (
                                <td
                                  key={header.key}
                                  className="px-1 py-0.5 truncate text-xs"
                                  title={String(
                                    value !== null && value !== undefined
                                      ? value
                                      : "N/A"
                                  )}
                                >
                                  <span className="truncate block">
                                    {String(
                                      value !== null && value !== undefined
                                        ? value
                                        : "N/A"
                                    )}
                                  </span>
                                </td>
                              );
                            })}
                          </tr>
                          {expandedTeacherId === teacher.teacherid && (
                            <tr
                              className={cn(
                                i % 2 === 0 ? "bg-gray-800" : "bg-gray-850"
                              )}
                            >
                              <td colSpan={tableHeaders.length} className="p-0">
                                <div className="flex flex-wrap justify-end items-center gap-2 p-3 bg-gray-700 border-t-2 border-teal-500">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="border-yellow-500 text-yellow-500 hover:bg-yellow-500 hover:text-white bg-transparent"
                                    onClick={() => setTeacherToEdit(teacher)}
                                    disabled={isLoading}
                                  >
                                    <Edit3 className="h-4 w-4 mr-1.5" /> Edit
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="border-purple-500 text-purple-500 hover:bg-purple-500 hover:text-white bg-transparent"
                                    onClick={() =>
                                      setTeacherToResetPassword(teacher)
                                    }
                                    disabled={isLoading}
                                  >
                                    <Lock className="h-4 w-4 mr-1.5" /> Password
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="border-red-500 text-red-500 hover:bg-red-500 hover:text-white bg-transparent"
                                    onClick={() => setTeacherToDelete(teacher)}
                                    disabled={isLoading}
                                  >
                                    <Trash2 className="h-4 w-4 mr-1.5" /> Delete
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="border-blue-500 text-blue-500 hover:bg-blue-500 hover:text-white bg-transparent"
                                    onClick={() =>
                                      handleDownloadTeacherPdf(teacher)
                                    }
                                    disabled={isLoading}
                                  >
                                    <FileText className="h-4 w-4 mr-1.5" /> PDF
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Modals */}
      {isAddModalOpen && (
        <AddTeacherModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onSuccess={handleAddTeacherSuccess}
        />
      )}
      {teacherToEdit && (
        <EditTeacherModal
          isOpen={!!teacherToEdit}
          onClose={() => setTeacherToEdit(null)}
          onSuccess={handleEditTeacherSuccess}
          teacher={teacherToEdit}
        />
      )}
      {teacherToDelete && (
        <DeleteTeacherConfirmationDialog
          isOpen={!!teacherToDelete}
          onClose={() => setTeacherToDelete(null)}
          onConfirm={handleDeleteTeacher}
          teacherName={teacherToDelete.name}
        />
      )}
      {teacherToResetPassword && (
        <ResetTeacherPasswordModal
          isOpen={!!teacherToResetPassword}
          onClose={() => setTeacherToResetPassword(null)}
          onSuccess={handleResetPasswordSuccess}
          teacher={teacherToResetPassword}
        />
      )}
    </div>
  );
}
