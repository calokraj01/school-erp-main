"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Download, Users, BookOpen, Mail, Phone } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import TeacherService, { type TeacherProfile } from "@/lib/api/teacher-service";

export default function DirectorTeachersPage() {
  const { toast } = useToast();
  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [filteredTeachers, setFilteredTeachers] = useState<TeacherProfile[]>(
    []
  );
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchTeachers();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [searchQuery, teachers]);

  const fetchTeachers = async () => {
    try {
      setIsLoading(true);
      const data = await TeacherService.getTeachersList("", 0, 10000);
      setTeachers(data);
    } catch (error) {
      console.error("Error fetching teachers:", error);
      toast({
        title: "Error",
        description: "Failed to fetch teachers. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const applyFilters = () => {
    if (searchQuery.trim() === "") {
      setFilteredTeachers(teachers);
    } else {
      const filtered = teachers.filter(
        (teacher) =>
          teacher.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          teacher.teacherid.toLowerCase().includes(searchQuery.toLowerCase()) ||
          teacher.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
          teacher.email.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredTeachers(filtered);
    }
  };

  const getSubjectStats = () => {
    const subjectGroups = filteredTeachers.reduce((acc, teacher) => {
      const subject = teacher.subject;
      acc[subject] = (acc[subject] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    return Object.entries(subjectGroups).sort(([a], [b]) => a.localeCompare(b));
  };

  const getGenderStats = () => {
    const maleCount = filteredTeachers.filter(
      (t) => t.gender.toLowerCase() === "male" || t.gender.toLowerCase() === "m"
    ).length;
    const femaleCount = filteredTeachers.filter(
      (t) =>
        t.gender.toLowerCase() === "female" || t.gender.toLowerCase() === "f"
    ).length;
    const otherCount = filteredTeachers.length - maleCount - femaleCount;
    return { male: maleCount, female: femaleCount, other: otherCount };
  };

  const getClassTeacherCount = () => {
    return filteredTeachers.filter(
      (t) => t.classteacherofsection && t.classteacherofsection.trim() !== ""
    ).length;
  };

  const genderStats = getGenderStats();
  const subjectStats = getSubjectStats();
  const classTeacherCount = getClassTeacherCount();

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[calc(100vh-100px)]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="p-5 space-y-5">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 mb-2">
        <div>
          <h1 className="text-2xl font-bold text-white">Teachers Overview</h1>
          <p className="text-gray-400 mt-0.5">
            Comprehensive view of all teaching staff
          </p>
        </div>
        <div className="flex flex-col md:flex-row w-full md:w-auto items-stretch md:items-center gap-2 md:gap-2 mt-2 md:mt-0">
          <div className="relative w-full md:w-auto">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search teachers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-full md:w-56 bg-gray-800 border-gray-700 text-white"
            />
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
                  Total Teachers
                </p>
                <p className="text-2xl font-bold text-white leading-tight">
                  {filteredTeachers.length}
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
                  Male Teachers
                </p>
                <p className="text-2xl font-bold text-white leading-tight">
                  {genderStats.male}
                </p>
              </div>
              <Users className="h-6 w-6 text-green-200" />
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
                  Female Teachers
                </p>
                <p className="text-2xl font-bold text-white leading-tight">
                  {genderStats.female}
                </p>
              </div>
              <Users className="h-6 w-6 text-pink-200" />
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
                  Class Teachers
                </p>
                <p className="text-2xl font-bold text-white leading-tight">
                  {classTeacherCount}
                </p>
              </div>
              <BookOpen className="h-6 w-6 text-purple-200" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Teachers List */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Teaching Staff Directory</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[355px] overflow-y-auto pr-2 space-y-4">
            {filteredTeachers.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <p className="text-lg">No teachers found</p>
                <p className="text-sm">Try adjusting your search criteria</p>
              </div>
            ) : (
              filteredTeachers.map((teacher) => (
                <div
                  key={teacher.teacherid}
                  className="flex flex-col lg:flex-row lg:items-center justify-between p-6 bg-gray-800 rounded-lg hover:bg-gray-750 transition-colors"
                >
                  {/* Keep all the existing teacher card content exactly the same */}
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                        {teacher.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-semibold text-white text-lg">
                          {teacher.name}
                        </h3>
                        <p className="text-gray-400 text-sm">
                          ID: {teacher.teacherid}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3">
                      <div>
                        <p className="text-xs text-gray-400">Subject</p>
                        <p className="text-white font-medium">
                          {teacher.subject}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Gender</p>
                        <p className="text-white">{teacher.gender}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Joining Year</p>
                        <p className="text-white">{teacher.joiningyear}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Class Teacher</p>
                        <p className="text-white">
                          {teacher.classteacherofsection || "N/A"}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-gray-400" />
                        <p className="text-white text-sm">{teacher.email}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-gray-400" />
                        <p className="text-white text-sm">{teacher.phone}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 mt-4 lg:mt-0">
                    <Badge className="bg-blue-600 hover:bg-blue-700">
                      {teacher.subject}
                    </Badge>
                    {teacher.classteacherofsection && (
                      <Badge
                        variant="outline"
                        className="text-green-400 border-green-400"
                      >
                        Class Teacher: {teacher.classteacherofsection}
                      </Badge>
                    )}
                    {teacher.bloodgroup && (
                      <Badge
                        variant="outline"
                        className="text-red-400 border-red-400"
                      >
                        {teacher.bloodgroup}
                      </Badge>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
