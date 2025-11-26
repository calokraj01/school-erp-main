"use client";

import type React from "react";
import { useState, useEffect, useCallback } from "react";
import { Search, ChevronDown, Check, X, Clock } from "lucide-react";
import { format } from "date-fns";
import teacherAttendanceService, {
  type TeacherAttendanceData,
  type TeacherAttendanceUpdatePayload,
} from "@/lib/api/teacher-attendance-service"; // Adjust path as needed
import { useToast } from "@/components/ui/use-toast"; // Assuming you have this
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

// Define attendance states
const ATTENDANCE_STATES = ["absent", "present", "late"] as const;
type AttendanceStatus = (typeof ATTENDANCE_STATES)[number];

export default function TeacherAttendancePage() {
  const { toast } = useToast();
  const [teacherData, setTeacherData] = useState<TeacherAttendanceData[]>([]);
  const [filteredTeachers, setFilteredTeachers] = useState<
    TeacherAttendanceData[]
  >([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const fetchTeacherAttendance = useCallback(
    async (date: Date) => {
      setIsLoading(true);
      try {
        const formattedDate = format(date, "yyyy-MM-dd");
        const data = await teacherAttendanceService.getTeacherAttendance(
          formattedDate
        );
        setTeacherData(
          data.map((t) => ({ ...t, attendance: t.attendance || "absent" }))
        ); // Ensure attendance has a default
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to fetch teacher attendance.",
        });
        setTeacherData([]);
      } finally {
        setIsLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    fetchTeacherAttendance(currentDate);
  }, [currentDate, fetchTeacherAttendance]);

  useEffect(() => {
    let filtered = teacherData;
    if (searchQuery) {
      filtered = filtered.filter(
        (teacher) =>
          teacher.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          teacher.teacherid.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    setFilteredTeachers(filtered);
  }, [searchQuery, teacherData]);

  const totalTeachers = teacherData.length;
  const presentTeachers = teacherData.filter(
    (t) => t.attendance === "present"
  ).length;
  const absentTeachers = teacherData.filter(
    (t) => t.attendance === "absent"
  ).length;
  const lateTeachers = teacherData.filter(
    (t) => t.attendance === "late"
  ).length;

  const absentAndLateTeachersList = teacherData.filter(
    (t) => t.attendance === "absent" || t.attendance === "late"
  );

  const toggleTeacherAttendance = (teacherid: string) => {
    setTeacherData((prevData) =>
      prevData.map((teacher) => {
        if (teacher.teacherid === teacherid) {
          const currentIdx = ATTENDANCE_STATES.indexOf(
            teacher.attendance as AttendanceStatus
          );
          const nextIdx = (currentIdx + 1) % ATTENDANCE_STATES.length;
          return { ...teacher, attendance: ATTENDANCE_STATES[nextIdx] };
        }
        return teacher;
      })
    );
  };

  const handleSelectAllPresent = () => {
    const allMarkedPresent = filteredTeachers.every(
      (t) => t.attendance === "present"
    );
    setTeacherData((prevData) =>
      prevData.map((teacher) => {
        if (filteredTeachers.some((ft) => ft.teacherid === teacher.teacherid)) {
          return {
            ...teacher,
            attendance: allMarkedPresent ? "absent" : "present",
          };
        }
        return teacher;
      })
    );
  };

  const handleUpdateAttendance = async () => {
    setIsUpdating(true);
    const payload: TeacherAttendanceUpdatePayload[] = teacherData.map(
      (teacher) => ({
        teacherid: teacher.teacherid,
        attendance: teacher.attendance as AttendanceStatus,
      })
    );
    try {
      await teacherAttendanceService.updateTeacherAttendance(
        format(currentDate, "yyyy-MM-dd"),
        payload
      );
      toast({
        title: "Success",
        description: "Teacher attendance updated successfully.",
      });
      fetchTeacherAttendance(currentDate); // Refresh data
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update teacher attendance.",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDateChange = (date: Date | undefined) => {
    if (date) {
      setCurrentDate(date);
    }
    setShowDatePicker(false);
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const getAttendanceIcon = (status: AttendanceStatus | string) => {
    switch (status) {
      case "present":
        return <Check className="w-4 h-4 text-green-400" />;
      case "late":
        return <Clock className="w-4 h-4 text-yellow-400" />;
      case "absent":
        return <X className="w-4 h-4 text-red-400" />;
      default:
        return <X className="w-4 h-4 text-gray-500" />; // Fallback for unknown status
    }
  };

  if (isLoading && !teacherData.length) {
    return (
      <div className="flex flex-col h-full p-4">
        <div className="flex gap-4 mb-4">
          <Skeleton className="h-10 w-40 bg-gray-700" />
          <Skeleton className="h-10 w-[150px] bg-gray-700" />
        </div>
        <div className="flex gap-6 h-full">
          <div className="flex flex-col flex-1">
            <Skeleton className="h-[500px] w-full bg-gray-700 mb-4" />
            <div className="flex gap-4">
              <Skeleton className="h-10 w-40 bg-gray-700" />
              <Skeleton className="h-10 flex-1 bg-gray-700" />
            </div>
          </div>
          <div className="flex flex-col w-[300px] md:w-[400px]">
            <Skeleton className="h-32 w-full bg-gray-700 mb-4" />
            <Skeleton className="h-[300px] w-full bg-gray-700" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#111827", color: "#fff" }}>
      <div style={{ margin: 12 }}>
        {/* Page Title */}
        <h1 className="text-2xl font-semibold mb-4 text-teal-400">
          Teacher Attendance
        </h1>

        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-6">
          {/* Date Picker */}
          <div className="relative">
            <Button
              variant="outline"
              className="bg-gray-800 border-teal-500 hover:bg-gray-700 text-white w-48 justify-between"
              onClick={() => setShowDatePicker(!showDatePicker)}
            >
              {format(currentDate, "dd/MM/yyyy")}
              <ChevronDown className="w-5 h-5" />
            </Button>
            {showDatePicker && (
              <div className="absolute top-full left-0 mt-1 bg-gray-800 border border-teal-500 rounded-md shadow-lg z-20 p-2">
                {/* Basic date input for simplicity, can be replaced with shadcn Calendar */}
                <Input
                  type="date"
                  className="bg-gray-700 text-white p-2 rounded-md border-teal-600 focus:ring-teal-500"
                  value={format(currentDate, "yyyy-MM-dd")}
                  onChange={(e) =>
                    handleDateChange(new Date(e.target.value + "T00:00:00"))
                  } // Ensure time is neutral
                />
              </div>
            )}
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Input
              type="text"
              placeholder="Search by Name or ID"
              className="bg-gray-800 border-teal-500 focus:ring-teal-500 focus:border-teal-500 text-white pl-10"
              value={searchQuery}
              onChange={handleSearch}
            />
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
          {/* Left Column: Attendance Table */}
          <div className="flex flex-col flex-1 lg:w-2/3 bg-gray-800 border-2 border-teal-500 rounded-xl overflow-hidden">
            <div className="bg-teal-600 text-white py-3 px-4 flex sticky top-0 z-10">
              <div className="w-1/4 font-medium border-r border-teal-400">
                ID
              </div>
              <div className="w-1/2 font-medium border-r border-teal-400 pl-2">
                Name
              </div>
              <div className="w-1/4 text-center font-medium">
                <div className="flex items-center justify-center">
                  <span>Attendance</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleSelectAllPresent}
                    className="ml-2 p-1 h-auto hover:bg-teal-500"
                  >
                    <Check className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
            <div className="overflow-y-auto h-0 flex-grow custom-scrollbar">
              {isLoading && filteredTeachers.length === 0 ? (
                Array.from({ length: 10 }).map((_, index) => (
                  <div
                    key={index}
                    className="flex items-center py-3 px-4 border-b border-gray-700"
                  >
                    <div className="w-1/4">
                      <Skeleton className="h-4 w-20 bg-gray-700" />
                    </div>
                    <div className="w-1/2 pl-2">
                      <Skeleton className="h-4 w-40 bg-gray-700" />
                    </div>
                    <div className="w-1/4 flex justify-center">
                      <Skeleton className="h-6 w-6 rounded-md bg-gray-700" />
                    </div>
                  </div>
                ))
              ) : filteredTeachers.length > 0 ? (
                filteredTeachers.map((teacher, index) => (
                  <div
                    key={teacher.teacherid}
                    className={`flex items-center py-3 px-4 ${
                      index % 2 === 0 ? "bg-gray-850" : "bg-gray-800"
                    } hover:bg-gray-700/50 border-b border-gray-700`}
                  >
                    <div
                      className="w-1/4 text-sm truncate"
                      title={teacher.teacherid}
                    >
                      {teacher.teacherid}
                    </div>
                    <div
                      className="w-1/2 text-sm truncate pl-2"
                      title={teacher.name}
                    >
                      {teacher.name}
                    </div>
                    <div className="w-1/4 flex justify-center">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-7 w-7 border-gray-600 hover:border-teal-400 bg-transparent data-[state=present]:bg-green-500/20 data-[state=late]:bg-yellow-500/20 data-[state=absent]:bg-red-500/20"
                        onClick={() =>
                          toggleTeacherAttendance(teacher.teacherid)
                        }
                        data-state={teacher.attendance}
                      >
                        {getAttendanceIcon(
                          teacher.attendance as AttendanceStatus
                        )}
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-10 text-center text-gray-400">
                  No teachers found or match your search.
                </div>
              )}
            </div>
            {/* Action Buttons */}
            <div className="p-4 border-t border-teal-500 mt-auto sticky bottom-0 bg-gray-800">
              <div className="flex gap-4">
                {/* The Edit button was here. It has been removed. */}
                <Button
                  className="w-full bg-green-600 hover:bg-green-700 text-white" // Changed w-2/3 to w-full
                  onClick={handleUpdateAttendance}
                  disabled={isUpdating || isLoading}
                >
                  {isUpdating ? "Updating..." : "Update Attendance"}
                </Button>
              </div>
            </div>
          </div>

          {/* Right Column: Stats and Absentees */}
          <div className="flex flex-col lg:w-1/3 gap-6">
            {/* Teacher Attendance Stats */}
            <div className="bg-gray-800 border-2 border-teal-500 rounded-xl overflow-hidden">
              <div className="bg-rose-600 text-white p-3 text-center font-medium">
                Teacher Attendance Stats
              </div>
              <div className="p-4 grid grid-cols-2 gap-3 text-center">
                <div>
                  <div className="text-gray-400 text-xs">Total</div>
                  <div className="text-2xl font-bold text-orange-400">
                    {totalTeachers}
                  </div>
                </div>
                <div>
                  <div className="text-gray-400 text-xs">Present</div>
                  <div className="text-2xl font-bold text-green-400">
                    {presentTeachers}
                  </div>
                </div>
                <div>
                  <div className="text-gray-400 text-xs">Absent</div>
                  <div className="text-2xl font-bold text-red-400">
                    {absentTeachers}
                  </div>
                </div>
                <div>
                  <div className="text-gray-400 text-xs">Late</div>
                  <div className="text-2xl font-bold text-yellow-400">
                    {lateTeachers}
                  </div>
                </div>
              </div>
            </div>

            {/* Absentees List */}
            <div className="flex-1 flex flex-col bg-gray-800 border-2 border-teal-500 rounded-xl overflow-hidden min-h-[200px]">
              <div className="bg-teal-600 p-3 text-white text-center font-medium sticky top-0 z-10">
                Absent / Late Teachers
              </div>
              <div className="overflow-y-auto h-0 flex-grow custom-scrollbar p-1">
                {isLoading && absentAndLateTeachersList.length === 0 ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className="p-2 border-b border-gray-700">
                      <Skeleton className="h-4 w-3/4 bg-gray-700" />
                    </div>
                  ))
                ) : absentAndLateTeachersList.length > 0 ? (
                  absentAndLateTeachersList.map((teacher, index) => (
                    <div
                      key={teacher.teacherid}
                      className={`p-2 text-sm ${
                        index % 2 === 0 ? "bg-gray-850" : "bg-gray-800"
                      } border-b border-gray-700 flex justify-between items-center hover:bg-gray-700/50`}
                    >
                      <span className="truncate" title={teacher.name}>
                        {teacher.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          teacher.attendance === "absent"
                            ? "bg-red-500/30 text-red-300"
                            : teacher.attendance === "late"
                            ? "bg-yellow-500/30 text-yellow-300"
                            : ""
                        }`}
                      >
                        {teacher.attendance.toUpperCase()}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="p-4 text-center text-gray-400">
                    No absent or late teachers.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
