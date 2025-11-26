"use client";

import type React from "react";
import { useState, useEffect, useCallback } from "react";
import {
  Search,
  Download,
  Plus,
  ChevronDown,
  UserSquare2,
  Edit3,
  Trash2,
  FileText,
  Users,
  GraduationCap,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import StudentService, { type Student } from "@/lib/api/student-service";
import AddStudentModal from "@/components/management/students/add-student-modal";
import EditStudentModal from "@/components/management/students/edit-student-modal";
import DeleteConfirmationDialog from "@/components/management/students/delete-confirmation-dialog";
import saveAs from "file-saver";
import { generateStudentPdfReport } from "@/lib/utils/pdf-generator";

const formatDateForDisplay = (dateString?: string | null) => {
  if (!dateString) return "N/A";
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "Invalid Date";
    const displayDate = new Date(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate()
    );
    return displayDate.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch (e) {
    return "Invalid Date";
  }
};

export default function StudentsPage() {
  const { toast } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentSearchQuery, setCurrentSearchQuery] = useState("");
  const [sortField, setSortField] = useState<keyof Student | "actions" | null>(
    "name"
  );
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const [showAddModal, setShowAddModal] = useState(false);
  const [studentToEdit, setStudentToEdit] = useState<Student | null>(null);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);

  const [uniqueClasses, setUniqueClasses] = useState<string[]>(["All Classes"]);
  const [selectedClassFilter, setSelectedClassFilter] =
    useState<string>("All Classes");

  const fetchStudents = useCallback(async () => {
    setIsLoading(true);
    try {
      const classParam =
        selectedClassFilter === "All Classes" ? undefined : selectedClassFilter;
      const data = await StudentService.getStudents(
        currentSearchQuery,
        sortField === "actions" ? undefined : (sortField as string | undefined),
        sortDirection,
        classParam,
        0,
        10000
      );
      setStudents(data);
    } catch (error) {
      console.error("Failed to fetch students:", error);
      toast({
        title: "Error",
        description: "Failed to fetch students. Please try again.",
      });
      setStudents([]);
    } finally {
      setIsLoading(false);
    }
  }, [
    currentSearchQuery,
    sortField,
    sortDirection,
    selectedClassFilter,
    toast,
  ]);

  const fetchUniqueClasses = useCallback(async () => {
    try {
      const classesFromService =
        await StudentService.getUniqueClassesFromStudents();
      const validServiceClasses = classesFromService.filter(
        (cls) => cls && cls.trim() !== ""
      );
      const newUniqueClasses = [
        "All Classes",
        ...new Set(validServiceClasses),
      ].sort((a, b) => {
        if (a === "All Classes") return -1;
        if (b === "All Classes") return 1;
        return a.localeCompare(b);
      });

      setUniqueClasses((prevClasses) => {
        if (JSON.stringify(prevClasses) !== JSON.stringify(newUniqueClasses)) {
          return newUniqueClasses;
        }
        return prevClasses;
      });
    } catch (error) {
      console.error("Failed to fetch unique classes:", error);
      toast({
        title: "Error",
        description: "Could not load class filters.",
      });
      setUniqueClasses((prev) =>
        prev.includes("All Classes")
          ? prev
          : ["All Classes", ...prev.filter((c) => c !== "All Classes")]
      );
    }
  }, [toast]);

  useEffect(() => {
    fetchUniqueClasses();
  }, [fetchUniqueClasses]);

  useEffect(() => {
    fetchStudents();
  }, [
    selectedClassFilter,
    currentSearchQuery,
    sortField,
    sortDirection,
    fetchStudents,
  ]);

  const handleSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const handleApplyFilters = () => {
    setCurrentSearchQuery(searchQuery);
  };

  const handleClassFilterChange = (value: string) => {
    setSelectedClassFilter(value);
  };

  const handleSort = (field: keyof Student | "actions") => {
    if (field === "actions") return;
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const handleAddStudentSuccess = (newStudent: Student) => {
    fetchStudents();
    fetchUniqueClasses();
    setShowAddModal(false);
    toast({ title: "Success", description: "Student added successfully." });
  };

  const handleEditStudentSuccess = (updatedStudent: Student) => {
    fetchStudents();
    fetchUniqueClasses();
    setStudentToEdit(null);
    toast({ title: "Success", description: "Student updated successfully." });
  };

  const handleDeleteConfirmed = async () => {
    if (!studentToDelete) return;
    try {
      await StudentService.deleteStudent(studentToDelete.studentid);
      fetchStudents();
      fetchUniqueClasses();
      toast({
        title: "Success",
        description: `Student ${studentToDelete.name} deleted.`,
      });
    } catch (error) {
      console.error("Failed to delete student:", error);
      toast({
        title: "Error",
        description: "Failed to delete student. Please try again.",
      });
    } finally {
      setStudentToDelete(null);
    }
  };

  const handleDownloadAllCSV = async () => {
    try {
      const classParam =
        selectedClassFilter === "All Classes" ? undefined : selectedClassFilter;
      const blob = await StudentService.downloadStudents(
        currentSearchQuery,
        classParam
      );
      saveAs(
        blob,
        `students_data${
          currentSearchQuery ? `_search_${currentSearchQuery}` : ""
        }${classParam ? `_class_${classParam}` : ""}.csv`
      );
      toast({
        title: "Success",
        description: "Student data CSV download initiated.",
      });
    } catch (error) {
      console.error("Failed to download students data:", error);
      toast({
        title: "Error",
        description: "Failed to download student data CSV. Please try again.",
      });
    }
  };

  const handleDownloadStudentPdf = async (student: Student) => {
    try {
      await generateStudentPdfReport(student, {});
      toast({
        title: "Success",
        description: `PDF report for ${student.name} download initiated.`,
      });
    } catch (error) {
      console.error(
        `Failed to download PDF for student ${student.name}:`,
        error
      );
      toast({
        title: "Error",
        description: `Failed to download PDF report for ${student.name}. Please try again.`,
      });
    }
  };

  // Calculate statistics
  const totalStudents = students.length;
  const maleStudents = students.filter(
    (s) => s.gender?.toLowerCase() === "male"
  ).length;
  const femaleStudents = students.filter(
    (s) => s.gender?.toLowerCase() === "female"
  ).length;
  const uniqueClassesCount = new Set(
    students.map((s) => s.class_).filter(Boolean)
  ).size;

  return (
    <div className="mt-0 p-4 space-y-4 xl:space-y-6 max-w-full overflow-hidden students-main-content">
      {/* Mobile Statistics Cards - Only visible on small screens */}
      <div className="block lg:hidden space-y-4">
        <div>
          <h1 className="text-2xl mt-0 ml-11 font-bold text-white">
            Students Management
          </h1>
          <p className="ml-11 text-gray-400 text-sm">
            Manage student records and information
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Card className="bg-blue-600 border-blue-500">
            <CardContent className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-xs font-medium">
                    Total Students
                  </p>
                  <p className="text-lg font-bold text-white">
                    {totalStudents}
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
                  <p className="text-lg font-bold text-white">{maleStudents}</p>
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
                    {femaleStudents}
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
                  <p className="text-purple-100 text-xs font-medium">Classes</p>
                  <p className="text-lg font-bold text-white">
                    {uniqueClassesCount}
                  </p>
                </div>
                <GraduationCap className="h-6 w-6 text-purple-200" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Header and Controls */}
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4">
        <div>
          <h1
            className="text-3xl font-bold text-white hidden xl:block"
            style={{ marginTop: 0, marginBottom: 0 }}
          >
            Students Management
          </h1>
          <p className="text-gray-400 mt-1 hidden lg:block">
            Total Students: {isLoading ? "Loading..." : students.length}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row w-full lg:w-auto items-stretch sm:items-center gap-2 sm:gap-3">
          <div className="relative w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search students..."
              value={searchQuery}
              onChange={handleSearchInputChange}
              className="pl-10 w-full sm:w-64 bg-gray-800 border-gray-700 text-white"
              onKeyPress={(e) => e.key === "Enter" && handleApplyFilters()}
            />
          </div>
          <div className="w-full sm:w-auto">
            <Select
              value={selectedClassFilter}
              onValueChange={handleClassFilterChange}
            >
              <SelectTrigger className="w-full sm:w-40 bg-gray-800 border-gray-700 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-700 text-white">
                {uniqueClasses.map((cls) => (
                  <SelectItem key={cls} value={cls}>
                    {cls}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={handleApplyFilters}
            className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white"
            disabled={isLoading}
          >
            Apply Filters
          </Button>
          <Button
            onClick={handleDownloadAllCSV}
            className="w-full sm:w-auto bg-red-500 hover:bg-red-600 text-white"
            disabled={isLoading}
          >
            <Download className="h-4 w-4 mr-2" />
            Download CSV
          </Button>
        </div>
      </div>

      {/* Mobile Card Directory - Only visible on small screens */}
      <div className="block lg:hidden">
        <Card className="bg-gray-800 border-gray-700">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-white">Student Directory</CardTitle>
            <Button
              onClick={() => setShowAddModal(true)}
              className="bg-teal-600 hover:bg-teal-700 text-white ml-2"
              disabled={isLoading}
              size="sm"
            >
              <Plus className="h-4 w-4 mr-1" />
              Add Student
            </Button>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {isLoading ? (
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
              ) : students.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  No students found. Try adjusting your search or filters.
                </div>
              ) : (
                students.map((student) => (
                  <div
                    key={student.studentid}
                    className="bg-gray-700 rounded-lg p-4 hover:bg-gray-650 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                          {student.name?.[0]?.toUpperCase() || "?"}
                        </div>
                        <div>
                          <h3 className="font-semibold text-white">
                            {student.name}
                          </h3>
                          <p className="text-sm text-gray-400">
                            {student.studentid}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-gray-400">Class:</span>
                        <span className="ml-1 text-white">
                          {student.class_ || "N/A"}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400">Gender:</span>
                        <span className="ml-1 text-white">
                          {student.gender || "N/A"}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400">Year:</span>
                        <span className="ml-1 text-white">
                          {student.joiningyear || "N/A"}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400">Bus:</span>
                        <span className="ml-1 text-white">
                          {student.bus ? "Yes" : "No"}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        {student.bus && (
                          <Badge
                            variant="secondary"
                            className="bg-green-900 text-green-300 border-green-700"
                          >
                            Bus User
                          </Badge>
                        )}
                        {student.bloodgroup && (
                          <Badge
                            variant="outline"
                            className="border-gray-600 text-gray-300"
                          >
                            {student.bloodgroup}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center space-x-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setStudentToEdit(student)}
                          className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-gray-600"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setStudentToDelete(student)}
                          className="h-8 w-8 p-0 text-gray-400 hover:text-red-400 hover:bg-gray-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDownloadStudentPdf(student)}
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
              Student Directory
            </CardTitle>
            <Button
              onClick={() => setShowAddModal(true)}
              className="bg-teal-600 hover:bg-teal-700 text-white ml-4"
              disabled={isLoading}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Student
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto w-full">
              <div className="max-h-[415px] overflow-y-auto">
                <table className="w-full min-w-[500px] text-xs">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-amber-900 text-white text-xs">
                      <th className="px-1 py-0.5 text-left font-medium">
                        <div className="flex items-center">
                          <UserSquare2 className="h-4 w-4 mr-2 opacity-70" />
                          Student ID
                        </div>
                      </th>
                      <th
                        className="px-1 py-0.5 text-left font-medium cursor-pointer hover:bg-amber-800"
                        onClick={() => handleSort("name")}
                      >
                        <div className="flex items-center">
                          Name
                          {sortField === "name" && (
                            <ChevronDown
                              className={`h-4 w-4 ml-1 transition-transform ${
                                sortDirection === "desc" ? "rotate-180" : ""
                              }`}
                            />
                          )}
                        </div>
                      </th>
                      <th className="px-1 py-0.5 text-left font-medium">
                        Class
                      </th>
                      <th className="px-1 py-0.5 text-left font-medium">
                        Gender
                      </th>
                      <th className="px-1 py-0.5 text-left font-medium">
                        Joining Year
                      </th>
                      <th className="px-1 py-0.5 text-left font-medium">Bus</th>
                      <th className="px-1 py-0.5 text-left font-medium">
                        Blood Group
                      </th>
                      <th className="px-1 py-0.5 text-left font-medium">DOB</th>
                      <th className="px-1 py-0.5 text-left font-medium">
                        Parent
                      </th>
                      <th className="px-1 py-0.5 text-left font-medium">
                        Address
                      </th>
                      <th className="px-1 py-0.5 text-left font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="text-gray-300">
                    {isLoading ? (
                      Array.from({ length: 10 }).map((_, i) => (
                        <tr
                          key={`loading-${i}`}
                          className="border-b border-gray-700 animate-pulse"
                        >
                          <td className="px-1 py-0.5">
                            <div className="h-4 bg-gray-700 rounded w-20"></div>
                          </td>
                          <td className="px-1 py-0.5">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 bg-gray-700 rounded-full"></div>
                              <div className="h-4 bg-gray-700 rounded w-32"></div>
                            </div>
                          </td>
                          <td className="px-1 py-0.5">
                            <div className="h-4 bg-gray-700 rounded w-8"></div>
                          </td>
                          <td className="px-1 py-0.5">
                            <div className="h-4 bg-gray-700 rounded w-16"></div>
                          </td>
                          <td className="px-1 py-0.5">
                            <div className="h-4 bg-gray-700 rounded w-12"></div>
                          </td>
                          <td className="px-1 py-0.5">
                            <div className="h-6 bg-gray-700 rounded w-12"></div>
                          </td>
                          <td className="px-1 py-0.5">
                            <div className="h-4 bg-gray-700 rounded w-8"></div>
                          </td>
                          <td className="px-1 py-0.5">
                            <div className="h-4 bg-gray-700 rounded w-20"></div>
                          </td>
                          <td className="px-1 py-0.5">
                            <div className="h-4 bg-gray-700 rounded w-24"></div>
                          </td>
                          <td className="px-1 py-0.5">
                            <div className="h-4 bg-gray-700 rounded w-32"></div>
                          </td>
                          <td className="px-1 py-0.5">
                            <div className="h-4 bg-gray-700 rounded w-16"></div>
                          </td>
                        </tr>
                      ))
                    ) : students.length === 0 ? (
                      <tr>
                        <td
                          colSpan={11}
                          className="px-4 py-8 text-center text-gray-500"
                        >
                          No students found. Try adjusting your search or
                          filters.
                        </td>
                      </tr>
                    ) : (
                      students.map((student, index) => (
                        <tr
                          key={student.studentid}
                          className={`border-b border-gray-700 hover:bg-gray-750 transition-colors ${
                            index % 2 === 0 ? "bg-gray-800" : "bg-gray-850"
                          }`}
                        >
                          <td className="px-1 py-0.5 font-mono text-xs">
                            {student.studentid}
                          </td>
                          <td className="px-1 py-0.5">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center text-sm font-medium">
                                {student.name?.[0]?.toUpperCase() || "?"}
                              </div>
                              <span className="font-medium">
                                {student.name}
                              </span>
                            </div>
                          </td>
                          <td className="px-1 py-0.5">{student.class_}</td>
                          <td className="px-1 py-0.5">{student.gender}</td>
                          <td className="px-1 py-0.5">{student.joiningyear}</td>
                          <td className="px-1 py-0.5">
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium ${
                                student.bus
                                  ? "bg-green-900 text-green-300 border border-green-700"
                                  : "bg-red-900 text-red-300 border border-red-700"
                              }`}
                            >
                              {student.bus ? "Yes" : "No"}
                            </span>
                          </td>
                          <td className="px-1 py-0.5">
                            {student.bloodgroup || "N/A"}
                          </td>
                          <td className="px-1 py-0.5">
                            {formatDateForDisplay(student.dob)}
                          </td>
                          <td
                            className="px-1 py-0.5 max-w-[150px]"
                            title={student.parentname || ""}
                          >
                            <span className="truncate block">
                              {student.parentname || "N/A"}
                            </span>
                          </td>
                          <td
                            className="px-1 py-0.5 max-w-[200px]"
                            title={student.address || ""}
                          >
                            <span className="truncate block">
                              {student.address || "N/A"}
                            </span>
                          </td>
                          <td className="px-1 py-0.5">
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setStudentToEdit(student)}
                                className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-gray-600"
                              >
                                <Edit3 className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setStudentToDelete(student)}
                                className="h-8 w-8 p-0 text-gray-400 hover:text-red-400 hover:bg-gray-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  handleDownloadStudentPdf(student)
                                }
                                className="h-8 w-8 p-0 text-gray-400 hover:text-green-400 hover:bg-gray-600"
                              >
                                <FileText className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Modals */}
      {showAddModal && (
        <AddStudentModal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          onSuccess={handleAddStudentSuccess}
        />
      )}
      {studentToEdit && (
        <EditStudentModal
          isOpen={!!studentToEdit}
          onClose={() => setStudentToEdit(null)}
          onSuccess={handleEditStudentSuccess}
          student={studentToEdit}
        />
      )}
      {studentToDelete && (
        <DeleteConfirmationDialog
          isOpen={!!studentToDelete}
          onClose={() => setStudentToDelete(null)}
          onConfirm={handleDeleteConfirmed}
          studentName={studentToDelete.name}
        />
      )}
    </div>
  );
}
