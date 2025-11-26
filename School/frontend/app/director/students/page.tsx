"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Search,
  Download,
  Users,
  GraduationCap,
  BookOpen,
  Eye,
  Phone,
  Mail,
  MapPin,
  Award,
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import StudentService, {
  type Student,
  type StudentWithParent,
} from "@/lib/api/student-service";

export default function DirectorStudentsPage() {
  const { toast } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClass, setSelectedClass] = useState<string>("All Classes");
  const [uniqueClasses, setUniqueClasses] = useState<string[]>(["All Classes"]);
  const [selectedStudent, setSelectedStudent] =
    useState<StudentWithParent | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [totalClassesFromDB, setTotalClassesFromDB] = useState<number>(0);

  useEffect(() => {
    fetchStudents();
    fetchUniqueClasses();
    fetchTotalClasses();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [searchQuery, selectedClass, students]);

  const fetchStudents = async () => {
    try {
      setIsLoading(true);
      // Only apply class filter at backend level, search will be done frontend
      const data = await StudentService.getStudents(
        undefined, // Remove search from backend
        "name",
        "asc",
        selectedClass !== "All Classes" ? selectedClass : undefined,
        0,
        10000
      );
      setStudents(data);
    } catch (error) {
      console.error("Error fetching students:", error);
      toast({
        title: "Error",
        description: "Failed to fetch students. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchUniqueClasses = async () => {
    try {
      const classes = await StudentService.getUniqueClassesFromStudents();
      setUniqueClasses(["All Classes", ...classes]);
    } catch (error) {
      console.error("Error fetching classes:", error);
    }
  };

  const fetchTotalClasses = async () => {
    try {
      const classes = await StudentService.getManagedClasses();
      setTotalClassesFromDB(classes.length);
    } catch (error) {
      console.error("Error fetching total classes:", error);
    }
  };

  // Re-fetch data only when class filter changes
  useEffect(() => {
    fetchStudents();
  }, [selectedClass]);

  const applyFilters = () => {
    let filtered = students;

    // Apply frontend search filtering with proper null checks
    if (searchQuery.trim() !== "") {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (student) =>
          (student.name && student.name.toLowerCase().includes(query)) ||
          (student.studentid &&
            student.studentid.toLowerCase().includes(query)) ||
          (student.class_ && student.class_.toLowerCase().includes(query)) ||
          (student.parentname &&
            student.parentname.toLowerCase().includes(query)) ||
          (student.parentid &&
            student.parentid.toLowerCase().includes(query)) ||
          (student.rollno !== undefined &&
            student.rollno !== null &&
            student.rollno.toString().includes(query))
      );
    }

    setFilteredStudents(filtered);
  };

  const handleViewDetails = async (studentId: string) => {
    try {
      setIsLoadingDetails(true);
      const studentWithParent = await StudentService.getStudentWithParent(
        studentId
      );
      setSelectedStudent(studentWithParent);
      setIsDetailModalOpen(true);
    } catch (error) {
      console.error("Error fetching student details:", error);
      toast({
        title: "Error",
        description: "Failed to fetch student details. Please try again.",
      });
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return "N/A";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-GB", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return "Invalid Date";
    }
  };

  const getGenderStats = () => {
    const maleCount = filteredStudents.filter(
      (s) =>
        s.gender &&
        (s.gender.toLowerCase() === "male" || s.gender.toLowerCase() === "m")
    ).length;
    const femaleCount = filteredStudents.filter(
      (s) =>
        s.gender &&
        (s.gender.toLowerCase() === "female" || s.gender.toLowerCase() === "f")
    ).length;
    const otherCount = filteredStudents.length - maleCount - femaleCount;
    return { male: maleCount, female: femaleCount, other: otherCount };
  };

  const getClassStats = () => {
    const classGroups = filteredStudents.reduce((acc, student) => {
      if (student.class_) {
        const classKey = student.class_;
        acc[classKey] = (acc[classKey] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);
    return Object.entries(classGroups).sort(([a], [b]) => a.localeCompare(b));
  };

  const genderStats = getGenderStats();
  const classStats = getClassStats();

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[calc(100vh-100px)]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="p-5 space-y-5">
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4">
        <div className="mb-2 md:mb-4 lg:mb-0">
          <h1 className="text-3xl font-bold text-white">Students Overview</h1>
          <p className="text-gray-400 mt-1">
            Comprehensive view of all students in the school
          </p>
        </div>
        <div className="flex flex-col md:flex-row w-full md:w-full lg:w-auto items-stretch md:items-center gap-2 md:gap-3">
          <div className="relative w-full md:w-auto">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search students..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-full md:w-64 bg-gray-800 border-gray-700 text-white"
            />
          </div>
          <div className="w-full md:w-auto">
            <Select value={selectedClass} onValueChange={setSelectedClass}>
              <SelectTrigger className="w-full md:w-40 bg-gray-800 border-gray-700 text-white">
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
            variant="default"
            className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 pt-3">
        <Card
          className="bg-gradient-to-r from-blue-600 to-blue-700 border-0"
          style={{
            maxHeight: "70px",
            minHeight: "60px",
            overflow: "hidden",
            paddingTop: "17px",
          }}
        >
          <CardContent className="h-full">
            <div className="flex items-center justify-between h-full">
              <div>
                <p className="text-blue-100 text-xs font-medium mb-0.5">
                  Total Students
                </p>
                <p className="text-2xl font-bold text-white leading-tight">
                  {filteredStudents.length}
                </p>
              </div>
              <Users className="h-6 w-6 text-blue-200" />
            </div>
          </CardContent>
        </Card>
        <Card
          className="bg-gradient-to-r from-green-600 to-green-700 border-0"
          style={{
            maxHeight: "70px",
            minHeight: "60px",
            overflow: "hidden",
            paddingTop: "17px",
          }}
        >
          <CardContent className="h-full">
            <div className="flex items-center justify-between h-full">
              <div>
                <p className="text-green-100 text-xs font-medium mb-0.5">
                  Male Students
                </p>
                <p className="text-2xl font-bold text-white leading-tight">
                  {genderStats.male}
                </p>
              </div>
              <GraduationCap className="h-6 w-6 text-green-200" />
            </div>
          </CardContent>
        </Card>
        <Card
          className="bg-gradient-to-r from-pink-600 to-pink-700 border-0"
          style={{
            maxHeight: "70px",
            minHeight: "60px",
            overflow: "hidden",
            paddingTop: "17px",
          }}
        >
          <CardContent className="h-full">
            <div className="flex items-center justify-between h-full">
              <div>
                <p className="text-pink-100 text-xs font-medium mb-0.5">
                  Female Students
                </p>
                <p className="text-2xl font-bold text-white leading-tight">
                  {genderStats.female}
                </p>
              </div>
              <GraduationCap className="h-6 w-6 text-pink-200" />
            </div>
          </CardContent>
        </Card>
        <Card
          className="bg-gradient-to-r from-purple-600 to-purple-700 border-0"
          style={{
            maxHeight: "70px",
            minHeight: "60px",
            overflow: "hidden",
            paddingTop: "17px",
          }}
        >
          <CardContent className="h-full">
            <div className="flex items-center justify-between h-full">
              <div>
                <p className="text-purple-100 text-xs font-medium mb-0.5">
                  Classes
                </p>
                <p className="text-2xl font-bold text-white leading-tight">
                  {totalClassesFromDB}
                </p>
              </div>
              <BookOpen className="h-6 w-6 text-purple-200" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Students List */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Student Directory</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto w-full">
            <div className="max-h-[350px] overflow-y-auto space-y-3 min-w-[400px]">
              {filteredStudents.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <p className="text-lg">No students found</p>
                  <p className="text-sm">Try adjusting your search criteria</p>
                </div>
              ) : (
                <table className="w-full min-w-[400px] border-collapse text-white text-xs">
                  <thead className="sticky top-0 bg-gray-800 z-10">
                    <tr>
                      <th className="px-2 py-2 text-left font-medium text-gray-400 uppercase tracking-wider border-b border-gray-700">
                        ID
                      </th>
                      <th className="px-2 py-2 text-left font-medium text-gray-400 uppercase tracking-wider border-b border-gray-700">
                        Name
                      </th>
                      <th className="px-2 py-2 text-left font-medium text-gray-400 uppercase tracking-wider border-b border-gray-700">
                        Class
                      </th>
                      <th className="px-2 py-2 text-left font-medium text-gray-400 uppercase tracking-wider border-b border-gray-700">
                        Roll
                      </th>
                      <th className="px-2 py-2 text-left font-medium text-gray-400 uppercase tracking-wider border-b border-gray-700">
                        Gender
                      </th>
                      <th className="px-2 py-2 text-left font-medium text-gray-400 uppercase tracking-wider border-b border-gray-700">
                        Year
                      </th>
                      <th className="px-2 py-2 text-left font-medium text-gray-400 uppercase tracking-wider border-b border-gray-700">
                        Tags
                      </th>
                      <th className="px-2 py-2 text-left font-medium text-gray-400 uppercase tracking-wider border-b border-gray-700">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {filteredStudents.map((student, i) => (
                      <tr
                        key={student.studentid}
                        className={i % 2 === 0 ? "bg-gray-850" : "bg-gray-800"}
                      >
                        <td className="px-2 py-2 font-mono text-xs">
                          {student.studentid || "N/A"}
                        </td>
                        <td className="px-2 py-2 flex items-center gap-2">
                          <div className="w-8 h-8 rounded-md bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-xs font-semibold text-white shrink-0">
                            {student.name
                              ? student.name.charAt(0).toUpperCase()
                              : "?"}
                          </div>
                          <span className="font-semibold text-white text-xs truncate">
                            {student.name || "Unknown"}
                          </span>
                        </td>
                        <td className="px-2 py-2">{student.class_ || "N/A"}</td>
                        <td className="px-2 py-2">{student.rollno || "N/A"}</td>
                        <td className="px-2 py-2">{student.gender || "N/A"}</td>
                        <td className="px-2 py-2">
                          {student.joiningyear || "N/A"}
                        </td>
                        <td className="px-2 py-2">
                          <div className="flex flex-wrap gap-1">
                            {student.bus && (
                              <Badge
                                variant="default"
                                className="bg-green-600 hover:bg-green-700"
                              >
                                Bus User
                              </Badge>
                            )}
                            {student.bloodgroup && (
                              <Badge
                                variant="outline"
                                className="text-red-400 border-red-400"
                              >
                                {student.bloodgroup}
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="px-2 py-2">
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => handleViewDetails(student.studentid)}
                            disabled={isLoadingDetails}
                            className="bg-purple-600 hover:bg-purple-700 text-white"
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Student Details Modal */}
      <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-gray-900 border-gray-700 text-white">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-white">
              {selectedStudent?.name || "Student"} - Complete Details
            </DialogTitle>
          </DialogHeader>

          {selectedStudent && (
            <div className="space-y-6">
              {/* Student Basic Info */}
              <Card className="bg-gray-800 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <GraduationCap className="h-5 w-5" />
                    Student Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-400">Student ID</p>
                    <p className="text-white font-medium">
                      {selectedStudent.studentid || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Full Name</p>
                    <p className="text-white font-medium">
                      {selectedStudent.name || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Class</p>
                    <p className="text-white font-medium">
                      {selectedStudent.class_ || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Roll Number</p>
                    <p className="text-white font-medium">
                      {selectedStudent.rollno || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Gender</p>
                    <p className="text-white font-medium">
                      {selectedStudent.gender || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Joining Year</p>
                    <p className="text-white font-medium">
                      {selectedStudent.joiningyear || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Date of Birth</p>
                    <p className="text-white font-medium">
                      {formatDate(selectedStudent.dob)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Blood Group</p>
                    <p className="text-white font-medium">
                      {selectedStudent.bloodgroup || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Bus Transport</p>
                    <Badge
                      variant={selectedStudent.bus ? "default" : "outline"}
                    >
                      {selectedStudent.bus ? "Yes" : "No"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Parent Information */}
              {selectedStudent.parent && (
                <Card className="bg-gray-800 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Users className="h-5 w-5" />
                      Parent Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-400">Parent ID</p>
                      <p className="text-white font-medium">
                        {selectedStudent.parent.parentid || "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Parent Name</p>
                      <p className="text-white font-medium">
                        {selectedStudent.parent.name || "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400 flex items-center gap-1">
                        <Phone className="h-4 w-4" />
                        Phone Number
                      </p>
                      <p className="text-white font-medium">
                        {selectedStudent.parent.phone || "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400 flex items-center gap-1">
                        <Mail className="h-4 w-4" />
                        Email Address
                      </p>
                      <p className="text-white font-medium">
                        {selectedStudent.parent.email || "N/A"}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Address Information */}
              {(selectedStudent.address ||
                selectedStudent.city ||
                selectedStudent.state) && (
                <Card className="bg-gray-800 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <MapPin className="h-5 w-5" />
                      Address Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <p className="text-sm text-gray-400">Address</p>
                      <p className="text-white font-medium">
                        {selectedStudent.address || "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">City</p>
                      <p className="text-white font-medium">
                        {selectedStudent.city || "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">State</p>
                      <p className="text-white font-medium">
                        {selectedStudent.state || "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Pincode</p>
                      <p className="text-white font-medium">
                        {selectedStudent.pincode || "N/A"}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Academic Performance */}
              <Card className="bg-gray-800 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Award className="h-5 w-5" />
                    Academic Performance
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-gray-700 rounded-lg">
                    <p className="text-sm text-gray-400 mb-2">Quarterly</p>
                    <p className="text-2xl font-bold text-white">
                      {selectedStudent.quarterlypercentage || 0}%
                    </p>
                    <p className="text-sm text-gray-400">
                      ({selectedStudent.quarterlytotalmarks || 0} marks)
                    </p>
                  </div>
                  <div className="text-center p-4 bg-gray-700 rounded-lg">
                    <p className="text-sm text-gray-400 mb-2">Half Yearly</p>
                    <p className="text-2xl font-bold text-white">
                      {selectedStudent.halfyearlypercentage || 0}%
                    </p>
                    <p className="text-sm text-gray-400">
                      ({selectedStudent.halfyearlytotalmarks || 0} marks)
                    </p>
                  </div>
                  <div className="text-center p-4 bg-gray-700 rounded-lg">
                    <p className="text-sm text-gray-400 mb-2">Annual</p>
                    <p className="text-2xl font-bold text-white">
                      {selectedStudent.annualpercentage || 0}%
                    </p>
                    <p className="text-sm text-gray-400">
                      ({selectedStudent.annualtotalmarks || 0} marks)
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
