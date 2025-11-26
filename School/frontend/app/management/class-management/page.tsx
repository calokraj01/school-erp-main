"use client";

import type React from "react";
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  PlusCircle,
  Trash2,
  Download,
  ChevronDown,
  ChevronUp,
  BookOpen,
  User,
  Save,
  Users,
  FileText,
  Edit3,
} from "lucide-react";
import { toast } from "sonner";
import ClassService from "@/lib/api/class-service";
import type {
  ClassManagementSummary,
  ClassDayTimetable,
  ClassPeriodSlot,
  TeacherSubjectInfo,
  UpdateTeacherTimetableSlotPayload,
} from "@/schemas/class-timetable-types";
import { Skeleton } from "@/components/ui/skeleton";
import AddClassModal from "@/components/management/classes/add-class-modal";
import AssignClassTeacherModal from "@/components/management/classes/assign-class-teacher-modal";
import { generateClassTimetablePdf } from "@/lib/utils/pdf-class-timetable-generator"; // New PDF generator
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const MAX_SUPPORTED_PERIODS_DB = 6;

// EditableTimetableSlot and ClassTimetableDisplay components remain largely the same as before
// Small change in EditableTimetableSlot: default subject to "FREE" if null/undefined
// Small change in ClassTimetableDisplay: ensure displayedPeriods default is an array of ClassPeriodSlot

interface EditableTimetableSlotProps {
  currentPeriodSlot: ClassPeriodSlot;
  selectedClass: string;
  selectedDay: string;
  allSubjects: string[];
  teachersBySubject: Record<string, TeacherSubjectInfo[]>;
  onSlotUpdate: (payload: UpdateTeacherTimetableSlotPayload) => Promise<void>;
  fetchTeachersForSubject: (subject: string) => void;
  isLoadingTeachers: boolean;
}

const EditableTimetableSlot: React.FC<EditableTimetableSlotProps> = ({
  currentPeriodSlot,
  selectedClass,
  selectedDay,
  allSubjects,
  teachersBySubject,
  onSlotUpdate,
  fetchTeachersForSubject,
  isLoadingTeachers,
}) => {
  const [editSubject, setEditSubject] = useState(
    currentPeriodSlot.subject_activity || "FREE"
  );
  const [editTeacherId, setEditTeacherId] = useState(
    currentPeriodSlot.teacher_id || ""
  );
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    setEditSubject(currentPeriodSlot.subject_activity || "FREE");
    setEditTeacherId(currentPeriodSlot.teacher_id || "");
    setIsEditing(false);
  }, [currentPeriodSlot]);

  const handleSubjectChange = (subject: string) => {
    setEditSubject(subject);
    setEditTeacherId("");
    if (subject && subject !== "FREE") {
      fetchTeachersForSubject(subject);
    }
  };

  const handleSave = async () => {
    if (editSubject !== "FREE" && !editTeacherId) {
      toast.error("Please select a teacher for the subject, or select 'FREE'.");
      return;
    }

    const payload: UpdateTeacherTimetableSlotPayload = {
      teacher_id: editTeacherId || currentPeriodSlot.teacher_id || "",
      day_of_week: selectedDay,
      period_number: currentPeriodSlot.period_number,
      new_subject_activity: editSubject === "FREE" ? "FREE" : editSubject,
      new_assigned_class: editSubject === "FREE" ? null : selectedClass,
    };

    if (!payload.teacher_id && editSubject !== "FREE") {
      toast.error("Cannot assign subject without a teacher.");
      return;
    }
    if (
      !payload.teacher_id &&
      editSubject === "FREE" &&
      !currentPeriodSlot.teacher_id
    ) {
      toast.info("Slot is already unassigned.");
      setIsEditing(false);
      return;
    }

    if (editSubject === "FREE" && currentPeriodSlot.teacher_id) {
      await onSlotUpdate({
        teacher_id: currentPeriodSlot.teacher_id,
        day_of_week: selectedDay,
        period_number: currentPeriodSlot.period_number,
        new_subject_activity: "FREE",
        new_assigned_class: null,
      });
    } else if (editSubject !== "FREE" && editTeacherId) {
      if (
        currentPeriodSlot.teacher_id &&
        currentPeriodSlot.teacher_id !== editTeacherId &&
        currentPeriodSlot.assigned_class_for_period === selectedClass
      ) {
        await onSlotUpdate({
          teacher_id: currentPeriodSlot.teacher_id,
          day_of_week: selectedDay,
          period_number: currentPeriodSlot.period_number,
          new_subject_activity: "FREE",
          new_assigned_class: null,
        });
      }
      await onSlotUpdate({
        teacher_id: editTeacherId,
        day_of_week: selectedDay,
        period_number: currentPeriodSlot.period_number,
        new_subject_activity: editSubject,
        new_assigned_class: selectedClass,
      });
    }
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="p-3 border border-teal-600 rounded-md bg-gray-800 shadow-lg space-y-3">
        <Select value={editSubject} onValueChange={handleSubjectChange}>
          <SelectTrigger className="w-full bg-gray-700 border-gray-600 text-white focus:ring-teal-500">
            <SelectValue placeholder="Select Subject/Activity" />
          </SelectTrigger>
          <SelectContent className="bg-gray-700 text-white border-gray-600">
            <SelectItem value="FREE">-- FREE --</SelectItem>
            {allSubjects.map((sub) => (
              <SelectItem key={sub} value={sub}>
                {sub}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={editTeacherId}
          onValueChange={setEditTeacherId}
          disabled={editSubject === "FREE"}
        >
          <SelectTrigger className="w-full bg-gray-700 border-gray-600 text-white focus:ring-teal-500">
            <SelectValue placeholder="Select Teacher" />
          </SelectTrigger>
          <SelectContent className="bg-gray-700 text-white border-gray-600">
            <SelectItem value="none">-- No Teacher --</SelectItem>
            {isLoadingTeachers && (
              <SelectItem value="loading" disabled>
                Loading teachers...
              </SelectItem>
            )}
            {(teachersBySubject[editSubject] || []).map((t) => (
              <SelectItem key={t.teacherid} value={t.teacherid}>
                {t.name} ({t.subject})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex justify-end gap-2 pt-2">
          <Button
            onClick={() => setIsEditing(false)}
            variant="ghost"
            size="sm"
            className="text-gray-300 hover:bg-gray-700"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            size="sm"
            className="bg-teal-500 hover:bg-teal-600 text-white"
          >
            <Save size={16} className="mr-2" />
            Confirm
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 group relative min-h-[70px]">
      {currentPeriodSlot.subject_activity &&
      currentPeriodSlot.subject_activity !== "FREE" ? (
        <>
          <div className="font-medium text-white flex items-center gap-1.5">
            <BookOpen size={15} className="text-teal-400 flex-shrink-0" />{" "}
            {currentPeriodSlot.subject_activity}
          </div>
          <div className="text-xs text-gray-400 mt-1 flex items-center gap-1.5">
            <User size={13} className="flex-shrink-0" />{" "}
            {currentPeriodSlot.teacher_name || "N/A"}
          </div>
        </>
      ) : (
        <span className="text-gray-500 italic text-sm">
          {currentPeriodSlot.subject_activity || "Unassigned"}
        </span>
      )}
      <Button
        variant="outline"
        size="icon"
        className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-600 hover:bg-gray-500 border-gray-500 text-teal-300"
        onClick={() => {
          setIsEditing(true);
          if (
            currentPeriodSlot.subject_activity &&
            currentPeriodSlot.subject_activity !== "FREE"
          ) {
            fetchTeachersForSubject(currentPeriodSlot.subject_activity);
          }
        }}
      >
        <Edit3 size={14} />
      </Button>
    </div>
  );
};

interface ClassTimetableDisplayProps {
  classNameProp: string;
  maxPeriodsToShow: number;
  onAddPeriodSlot: () => void;
}

const ClassTimetableDisplay: React.FC<ClassTimetableDisplayProps> = ({
  classNameProp,
  maxPeriodsToShow,
  onAddPeriodSlot,
}) => {
  const [selectedDay, setSelectedDay] = useState<string>(DAYS_OF_WEEK[0]);
  const [timetable, setTimetable] = useState<ClassDayTimetable | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [allSubjects, setAllSubjects] = useState<string[]>([]);
  const [teachersBySubject, setTeachersBySubject] = useState<
    Record<string, TeacherSubjectInfo[]>
  >({});
  const [isLoadingTeachers, setIsLoadingTeachers] = useState(false);

  const fetchTimetableForDay = useCallback(
    async (day: string) => {
      setIsLoading(true);
      try {
        const data = await ClassService.getClassDayTimetable(
          classNameProp,
          day
        );
        setTimetable(data);
      } catch (error) {
        toast.error(`Failed to load timetable for ${classNameProp} on ${day}.`);
        setTimetable(null);
      } finally {
        setIsLoading(false);
      }
    },
    [classNameProp]
  );

  const fetchAllSubjects = useCallback(async () => {
    try {
      const subjects = await ClassService.getAllSubjectsFromTeachers();
      setAllSubjects(subjects);
    } catch (error) {
      toast.error("Failed to load subjects list.");
    }
  }, []);

  const fetchTeachersForSubject = useCallback(
    async (subject: string) => {
      if (!subject || teachersBySubject[subject]?.length) return;
      setIsLoadingTeachers(true);
      try {
        const teachers = await ClassService.getTeachersBySubject(subject);
        setTeachersBySubject((prev) => ({ ...prev, [subject]: teachers }));
      } catch (error) {
        toast.error(`Failed to load teachers for ${subject}.`);
      } finally {
        setIsLoadingTeachers(false);
      }
    },
    [teachersBySubject]
  );

  useEffect(() => {
    fetchTimetableForDay(selectedDay);
    fetchAllSubjects();
  }, [selectedDay, fetchTimetableForDay, fetchAllSubjects]);

  const handleSlotUpdate = async (
    payload: UpdateTeacherTimetableSlotPayload
  ) => {
    try {
      await ClassService.updateTeacherTimetableSlot(payload);
      toast.success(`Timetable slot updated!`);
      fetchTimetableForDay(selectedDay);
    } catch (error) {
      toast.error(`Failed to update slot: ${(error as Error).message}`);
    }
  };

  const displayedPeriods =
    timetable?.periods.slice(0, maxPeriodsToShow) ||
    Array.from(
      { length: maxPeriodsToShow },
      (_, i) => ({ period_number: i + 1 } as ClassPeriodSlot)
    );

  return (
    <div className="p-4 border-t border-gray-700 bg-gray-800 rounded-b-md">
      <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-3">
        <Select value={selectedDay} onValueChange={setSelectedDay}>
          <SelectTrigger className="w-full sm:w-[180px] bg-gray-700 border-gray-600 text-white focus:ring-teal-500">
            <SelectValue placeholder="Select Day" />
          </SelectTrigger>
          <SelectContent className="bg-gray-700 text-white border-gray-600">
            {DAYS_OF_WEEK.map((day) => (
              <SelectItem key={day} value={day}>
                {day}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <h3 className="text-xl font-semibold text-white order-first sm:order-none">
          {classNameProp} - {selectedDay}
        </h3>
        <Button
          onClick={onAddPeriodSlot}
          variant="outline"
          className="text-teal-400 border-teal-400 hover:bg-teal-400 hover:text-gray-900 w-full sm:w-auto"
          disabled={maxPeriodsToShow >= MAX_SUPPORTED_PERIODS_DB}
        >
          <PlusCircle size={18} className="mr-2" /> Add Period Slot
        </Button>
      </div>
      {isLoading && <Skeleton className="h-60 w-full bg-gray-700 rounded-md" />}
      {!isLoading && !displayedPeriods.length && (
        <div className="text-center text-gray-400 py-10">
          No periods to display. Click 'Add Period Slot'.
        </div>
      )}
      {!isLoading && displayedPeriods.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-3 gap-4">
          {displayedPeriods.map((period) => (
            <Card
              key={`${classNameProp}-${selectedDay}-P${period.period_number}`}
              className="bg-gray-750 border-gray-600 shadow-md"
            >
              <CardHeader className="p-3 bg-gray-700 rounded-t-md">
                <CardTitle className="text-base font-semibold text-teal-300">
                  Period {period.period_number}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <EditableTimetableSlot
                  currentPeriodSlot={period}
                  selectedClass={classNameProp}
                  selectedDay={selectedDay}
                  allSubjects={allSubjects}
                  teachersBySubject={teachersBySubject}
                  onSlotUpdate={handleSlotUpdate}
                  fetchTeachersForSubject={fetchTeachersForSubject}
                  isLoadingTeachers={isLoadingTeachers}
                />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default function ClassManagementPage() {
  const [classes, setClasses] = useState<ClassManagementSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedClass, setExpandedClass] = useState<string | null>(null);
  const [maxPeriodsPerClass, setMaxPeriodsPerClass] = useState<
    Record<string, number>
  >({});
  const [isAddClassModalOpen, setIsAddClassModalOpen] = useState(false);
  const [isAssignTeacherModalOpen, setIsAssignTeacherModalOpen] =
    useState(false);
  const [selectedClassForTeacherAssign, setSelectedClassForTeacherAssign] =
    useState<ClassManagementSummary | null>(null);
  const [classToDelete, setClassToDelete] =
    useState<ClassManagementSummary | null>(null);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const fetchClassesSummary = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await ClassService.getAllClassesSummary();
      setClasses(data);
      const initialMaxPeriods: Record<string, number> = {};
      data.forEach((cls) => {
        initialMaxPeriods[cls.class_name] = 6;
      });
      setMaxPeriodsPerClass(initialMaxPeriods);
    } catch (error) {
      toast.error("Failed to load classes.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClassesSummary();
  }, [fetchClassesSummary]);

  const handleAddPeriodSlotForClass = (className: string) => {
    setMaxPeriodsPerClass((prev) => {
      const currentMax = prev[className] || 6;
      return {
        ...prev,
        [className]: Math.min(MAX_SUPPORTED_PERIODS_DB, currentMax + 1),
      };
    });
  };

  const openAssignTeacherModal = (cls: ClassManagementSummary) => {
    setSelectedClassForTeacherAssign(cls);
    setIsAssignTeacherModalOpen(true);
  };

  const openDeleteConfirmDialog = (cls: ClassManagementSummary) => {
    setClassToDelete(cls);
    setIsDeleteConfirmOpen(true);
  };

  const handleDeleteClass = async () => {
    if (!classToDelete) return;
    try {
      await ClassService.deleteClass(classToDelete.class_name);
      toast.success(
        `Class '${classToDelete.class_name}' deleted successfully.`
      );
      fetchClassesSummary(); // Refresh list
    } catch (error: any) {
      toast.error(
        error.response?.data?.detail ||
          `Failed to delete class '${classToDelete.class_name}'.`
      );
    } finally {
      setIsDeleteConfirmOpen(false);
      setClassToDelete(null);
    }
  };

  const handleDownloadTimetable = async (cls: ClassManagementSummary) => {
    setIsDownloadingPdf(true);
    toast.info(`Generating PDF for ${cls.class_name}...`);
    try {
      // Fetch the full timetable data for the class
      const fullTimetableData = await ClassService.getFullClassTimetable(
        cls.class_name
      );

      if (
        !fullTimetableData ||
        !fullTimetableData.timetable_by_day ||
        fullTimetableData.timetable_by_day.length === 0
      ) {
        toast.error(
          `No timetable data found for ${cls.class_name} to generate PDF.`
        );
        setIsDownloadingPdf(false);
        return;
      }

      await generateClassTimetablePdf(cls, fullTimetableData); // Pass the fetched data
      toast.success(`PDF for ${cls.class_name} downloaded.`);
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error(`Failed to generate PDF for ${cls.class_name}.`);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const filteredClasses = classes.filter((c) =>
    c.class_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="p-6 bg-gray-900 min-h-screen text-white">
        <CardHeader>
          <CardTitle className="text-3xl font-bold text-teal-400">
            Class Management
          </CardTitle>
        </CardHeader>
        <div className="mb-6 flex justify-between items-center">
          <Skeleton className="h-10 w-1/3 bg-gray-700" />
          <Skeleton className="h-10 w-32 bg-gray-700" />
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full mb-3 bg-gray-800" />
        ))}
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#111827" }}>
      <div style={{ margin: 12 }}>
        <Card className="bg-gray-800 border-gray-700 shadow-xl flex flex-col flex-grow overflow-hidden">
          <CardHeader className="border-b border-gray-700 shrink-0">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
              <CardTitle className="text-2xl md:text-3xl font-bold text-teal-400">
                Class Management
              </CardTitle>
              <div className="flex gap-2 w-full sm:w-auto">
                <div className="relative flex-grow sm:flex-grow-0 sm:w-60 md:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <Input
                    type="search"
                    placeholder="Search classes..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-gray-700 border-gray-600 text-white focus:ring-teal-500 focus:border-teal-500 w-full"
                  />
                </div>
                <Button
                  onClick={() => setIsAddClassModalOpen(true)}
                  className="bg-teal-500 hover:bg-teal-600 text-white whitespace-nowrap"
                >
                  <PlusCircle size={20} className="mr-2" /> Add Class
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent
            className="p-0 flex-grow overflow-y-auto"
            style={{ maxHeight: 545, overflowY: "auto" }}
          >
            {filteredClasses.length === 0 && !isLoading ? (
              <div className="text-center py-10 text-gray-400">
                No classes found.
              </div>
            ) : (
              <Accordion
                type="single"
                collapsible
                value={expandedClass || undefined}
                onValueChange={setExpandedClass}
              >
                {filteredClasses.map((cls) => (
                  <AccordionItem
                    value={cls.class_name}
                    key={cls.class_name}
                    className="border-b border-gray-700 last:border-b-0"
                  >
                    <AccordionTrigger className="p-4 hover:bg-gray-750 data-[state=open]:bg-gray-750 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500">
                      <div className="grid grid-cols-12 gap-x-2 items-center w-full">
                        <div className="col-span-12 sm:col-span-4 md:col-span-3">
                          <span className="font-semibold text-lg text-teal-300">
                            {cls.class_name}
                          </span>
                          {cls.class_teacher_name ? (
                            <span className="text-xs text-gray-400 ml-2">
                              (CT: {cls.class_teacher_name} -{" "}
                              {cls.class_teacher_id})
                            </span>
                          ) : (
                            <span className="text-xs text-orange-400 ml-2">
                              (No Class Teacher)
                            </span>
                          )}
                        </div>
                        <div className="col-span-12 sm:col-span-8 md:col-span-9 flex items-center justify-end gap-1 sm:gap-2 mt-2 sm:mt-0">
                          <span className="text-sm text-gray-400 hidden md:inline mr-auto">
                            {cls.class_teacher_name
                              ? "Change CT / "
                              : "Assign CT / "}{" "}
                            Manage Time Table
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-sky-400 hover:text-sky-300 h-8 w-8"
                            onClick={(e) => {
                              e.stopPropagation();
                              openAssignTeacherModal(cls);
                            }}
                            title={
                              cls.class_teacher_name
                                ? "Change Class Teacher"
                                : "Assign Class Teacher"
                            }
                          >
                            <Users size={16} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-red-400 hover:text-red-300 h-8 w-8"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDeleteConfirmDialog(cls);
                            }}
                            title="Delete Class"
                          >
                            <Trash2 size={16} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-green-400 hover:text-green-300 h-8 w-8"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDownloadTimetable(cls);
                            }}
                            title="Download Timetable PDF"
                            disabled={isDownloadingPdf}
                          >
                            {isDownloadingPdf ? (
                              <FileText size={18} className="animate-pulse" />
                            ) : (
                              <Download size={18} />
                            )}
                          </Button>
                          {expandedClass === cls.class_name ? (
                            <ChevronUp className="h-5 w-5 transition-transform duration-200 text-gray-300" />
                          ) : (
                            <ChevronDown className="h-5 w-5 transition-transform duration-200 text-gray-300" />
                          )}
                        </div>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      {expandedClass === cls.class_name && (
                        <ClassTimetableDisplay
                          classNameProp={cls.class_name}
                          maxPeriodsToShow={
                            maxPeriodsPerClass[cls.class_name] || 6
                          }
                          onAddPeriodSlot={() =>
                            handleAddPeriodSlotForClass(cls.class_name)
                          }
                        />
                      )}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            )}
          </CardContent>
        </Card>
        <AddClassModal
          isOpen={isAddClassModalOpen}
          onOpenChange={setIsAddClassModalOpen}
          onClassAdded={fetchClassesSummary}
        />
        <AssignClassTeacherModal
          isOpen={isAssignTeacherModalOpen}
          onOpenChange={setIsAssignTeacherModalOpen}
          onClassTeacherAssigned={fetchClassesSummary}
          targetClass={selectedClassForTeacherAssign}
        />
        <AlertDialog
          open={isDeleteConfirmOpen}
          onOpenChange={setIsDeleteConfirmOpen}
        >
          <AlertDialogContent className="bg-gray-800 border-gray-700 text-white">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-red-400">
                Are you absolutely sure?
              </AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the
                class
                <span className="font-semibold">
                  {" "}
                  {classToDelete?.class_name}
                </span>{" "}
                and all associated data (like timetable configurations linked
                directly to this class if any). Student records will NOT be
                deleted but their class association might be affected.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="text-gray-300 hover:bg-gray-700">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteClass}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                Yes, delete class
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
