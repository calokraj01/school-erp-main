"use client";

import { Checkbox } from "@/components/ui/checkbox";
import type React from "react";
import { useState, useEffect, type FormEvent, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import StudentService, {
  type StudentCreatePayload,
  type Student,
} from "@/lib/api/student-service";
import ParentService, {
  type Parent,
  type ParentCreateInternalPayload,
} from "@/lib/api/parent-service";
import { useToast } from "@/components/ui/use-toast";
import { Search, Eye, EyeOff } from "lucide-react";

interface AddStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newStudent: Student) => void;
}

const initialStudentFormData: Omit<StudentCreatePayload, "parentid"> = {
  rollno: "",
  name: "",
  gender: "Male",
  class_: "",
  joiningyear: new Date().getFullYear(),
  bus: false,
  bloodgroup: "",
  dob: "",
  parentname: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
};

const initialNewParentDetails = {
  phone: "",
  email: "",
  password: "",
  confirmPassword: "",
};

export default function AddStudentModal({
  isOpen,
  onClose,
  onSuccess,
}: AddStudentModalProps) {
  const { toast } = useToast();
  const [studentFormData, setStudentFormData] = useState<
    Omit<StudentCreatePayload, "parentid">
  >(initialStudentFormData);
  const [isLoading, setIsLoading] = useState(false);
  const [nextStudentId, setNextStudentId] = useState<string | null>(null);
  const [isFetchingStudentId, setIsFetchingStudentId] = useState(false);

  const [parentMode, setParentMode] = useState<
    "undecided" | "new" | "existing"
  >("undecided");
  const [newParentDetails, setNewParentDetails] = useState(
    initialNewParentDetails
  );
  const [nextParentIdToDisplay, setNextParentIdToDisplay] = useState<
    string | null
  >(null);
  const [isFetchingParentId, setIsFetchingParentId] = useState(false);
  const [parentSearchQuery, setParentSearchQuery] = useState("");
  const [searchedParents, setSearchedParents] = useState<Parent[]>([]);
  const [isSearchingParents, setIsSearchingParents] = useState(false);
  const [selectedExistingParent, setSelectedExistingParent] =
    useState<Parent | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [availableManagedClasses, setAvailableManagedClasses] = useState<
    string[]
  >([]);
  const [isFetchingClasses, setIsFetchingClasses] = useState(false);

  const resetAllForms = useCallback(() => {
    setStudentFormData(initialStudentFormData);
    setNextStudentId(null);
    setIsFetchingStudentId(false);
    setParentMode("undecided");
    setNewParentDetails(initialNewParentDetails);
    setNextParentIdToDisplay(null);
    setIsFetchingParentId(false);
    setParentSearchQuery("");
    setSearchedParents([]);
    setSelectedExistingParent(null);
    setIsSearchingParents(false);
  }, []);

  useEffect(() => {
    if (isOpen) {
      if (!nextStudentId && !isFetchingStudentId) {
        setIsFetchingStudentId(true);
        StudentService.getNextStudentId()
          .then(setNextStudentId)
          .catch((err) => {
            console.error("Error fetching next student ID:", err);
            toast({
              title: "Error",
              description:
                (err as Error).message || "Could not fetch next Student ID.",
              variant: "destructive",
            });
            setNextStudentId("Error");
          })
          .finally(() => setIsFetchingStudentId(false));
      }
      if (availableManagedClasses.length === 0 && !isFetchingClasses) {
        setIsFetchingClasses(true);
        StudentService.getManagedClasses()
          .then((classesFromService) => {
            const validClasses = classesFromService.filter(
              (cls) => cls && cls.trim() !== ""
            );
            setAvailableManagedClasses(validClasses);
          })
          .catch((err) => {
            console.error("Error fetching managed classes:", err);
            toast({
              title: "Error",
              description:
                (err as Error).message || "Could not load class list.",
              variant: "destructive",
            });
            setAvailableManagedClasses([]);
          })
          .finally(() => setIsFetchingClasses(false));
      }
    } else {
      resetAllForms();
    }
  }, [
    isOpen,
    nextStudentId,
    isFetchingStudentId,
    availableManagedClasses.length,
    isFetchingClasses,
    toast,
    resetAllForms,
  ]);

  useEffect(() => {
    if (
      isOpen &&
      parentMode === "new" &&
      !nextParentIdToDisplay &&
      !isFetchingParentId
    ) {
      setIsFetchingParentId(true);
      ParentService.getNextParentId()
        .then(setNextParentIdToDisplay)
        .catch((err) => {
          console.error("Error fetching next parent ID:", err);
          toast({
            title: "Error",
            description:
              (err as Error).message || "Could not fetch next Parent ID.",
            variant: "destructive",
          });
          setNextParentIdToDisplay("Error");
        })
        .finally(() => setIsFetchingParentId(false));
    }
  }, [isOpen, parentMode, nextParentIdToDisplay, isFetchingParentId, toast]);

  const handleStudentFormChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    setStudentFormData((prev) => ({
      ...prev,
      [name]:
        type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleStudentSelectChange = (
    name: keyof typeof initialStudentFormData,
    value: string | boolean | number
  ) => {
    setStudentFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleNewParentDetailsChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = e.target;
    setNewParentDetails((prev) => ({ ...prev, [name]: value }));
  };

  const handleParentSearch = async () => {
    if (!parentSearchQuery.trim()) {
      setSearchedParents([]);
      return;
    }
    setIsSearchingParents(true);
    try {
      const results = await ParentService.searchParents(parentSearchQuery);
      setSearchedParents(results);
      if (results.length === 0) {
        toast({
          title: "No Results",
          description: "No parents found matching your search.",
          variant: "default",
        });
      }
    } catch (error) {
      console.error("handleParentSearch error:", error); // Log the error object itself
      toast({
        title: "Search Error",
        description:
          (error as Error)?.message ||
          "Failed to search parents. Please try again.",
        variant: "destructive",
      });
      setSearchedParents([]);
    } finally {
      setIsSearchingParents(false);
    }
  };

  useEffect(() => {
    if (parentMode === "existing" && parentSearchQuery.trim().length > 0) {
      const timerId = setTimeout(() => {
        handleParentSearch();
      }, 500);
      return () => clearTimeout(timerId);
    } else if (
      parentMode === "existing" &&
      parentSearchQuery.trim().length === 0
    ) {
      setSearchedParents([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parentSearchQuery, parentMode]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    if (
      !studentFormData.name ||
      !studentFormData.rollno ||
      !studentFormData.class_ ||
      !studentFormData.parentname ||
      !studentFormData.dob
    ) {
      toast({
        title: "Missing Fields",
        description:
          "Please fill all required student details, including selecting a class.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }
    if (parentMode === "undecided") {
      toast({
        title: "Parent Details",
        description:
          "Please choose to create a new parent or link an existing one.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    let finalParentId: string | null = null;

    if (parentMode === "new") {
      if (
        !newParentDetails.phone ||
        !newParentDetails.email ||
        !newParentDetails.password ||
        !newParentDetails.confirmPassword
      ) {
        toast({
          title: "Missing Parent Fields",
          description: "Please fill all new parent details and credentials.",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }
      if (newParentDetails.password !== newParentDetails.confirmPassword) {
        toast({
          title: "Password Mismatch",
          description: "Parent passwords do not match.",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }
      try {
        const parentPayload: ParentCreateInternalPayload = {
          name: studentFormData.parentname,
          phone: newParentDetails.phone,
          email: newParentDetails.email,
          password: newParentDetails.password,
        };
        const createdParent = await ParentService.createParent(parentPayload);
        finalParentId = createdParent.parentid;
        toast({
          title: "Parent Created",
          description: `Parent ${createdParent.name} created with ID ${createdParent.parentid}.`,
          className: "bg-green-600 text-white",
        });
      } catch (error) {
        console.error("Failed to create parent:", error);
        toast({
          title: "Error Creating Parent",
          description: (error as Error)?.message || "Could not create parent.",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }
    } else if (parentMode === "existing") {
      if (!selectedExistingParent) {
        toast({
          title: "No Parent Selected",
          description: "Please search and select an existing parent.",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }
      finalParentId = selectedExistingParent.parentid;
      setStudentFormData((prev) => ({
        ...prev,
        parentname: selectedExistingParent.name,
      }));
    }

    try {
      const studentPayload: StudentCreatePayload = {
        ...studentFormData,
        rollno: Number(studentFormData.rollno),
        joiningyear: Number(studentFormData.joiningyear),
        parentid: finalParentId,
        parentname:
          parentMode === "existing" && selectedExistingParent
            ? selectedExistingParent.name
            : studentFormData.parentname,
      };
      const newStudent = await StudentService.createStudent(studentPayload);
      toast({
        title: "Student Added",
        description: `Student ${newStudent.name} (ID: ${newStudent.studentid}) added successfully.`,
        className: "bg-green-600 text-white",
      });
      onSuccess(newStudent);
    } catch (error) {
      console.error("Failed to add student:", error);
      toast({
        title: "Error Adding Student",
        description: (error as Error)?.message || "Could not add student.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 20 }, (_, i) => currentYear - i);

  const handleDialogClose = () => {
    resetAllForms();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleDialogClose()}>
      <DialogContent className="sm:max-w-[700px] bg-gray-850 border-gray-700 text-white">
        <DialogHeader>
          <DialogTitle className="text-teal-400 text-xl">
            Add New Student
          </DialogTitle>
        </DialogHeader>
        <form
          id="addStudentFormWithParent"
          onSubmit={handleSubmit}
          className="space-y-6 py-3 max-h-[80vh] overflow-y-auto custom-scrollbar pr-3"
        >
          {/* Student Details Section */}
          <section className="space-y-4 p-4 border border-gray-700 rounded-md">
            <h3 className="text-lg font-semibold text-teal-500">
              Student Information
            </h3>
            <div>
              <Label htmlFor="nextStudentIdDisplay">Student ID (Auto)</Label>
              <Input
                id="nextStudentIdDisplay"
                type="text"
                value={
                  isFetchingStudentId ? "Fetching..." : nextStudentId || "N/A"
                }
                readOnly
                className="mt-1 bg-gray-700 border-gray-600 text-gray-300"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">
                  Full Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="name"
                  name="name"
                  value={studentFormData.name}
                  onChange={handleStudentFormChange}
                  required
                  className="mt-1 bg-gray-700 border-gray-600 text-black"
                />
              </div>
              <div>
                <Label htmlFor="rollno">
                  Roll Number <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="rollno"
                  name="rollno"
                  type="number"
                  value={studentFormData.rollno}
                  onChange={handleStudentFormChange}
                  required
                  className="mt-1 bg-gray-700 border-gray-600 text-black"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="class_">
                  Class <span className="text-red-500">*</span>
                </Label>
                <Select
                  name="class_"
                  value={studentFormData.class_}
                  onValueChange={(value) =>
                    handleStudentSelectChange("class_", value)
                  }
                  required
                >
                  <SelectTrigger className="w-full mt-1 bg-gray-700 border-gray-600 text-black">
                    <SelectValue
                      placeholder={
                        isFetchingClasses
                          ? "Loading classes..."
                          : "Select class"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-700 text-white border-gray-600">
                    {isFetchingClasses ? (
                      <SelectItem value="loading" disabled>
                        Loading classes...
                      </SelectItem>
                    ) : availableManagedClasses.length > 0 ? (
                      availableManagedClasses.map((cls) => (
                        <SelectItem key={cls} value={cls}>
                          {cls}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="NoClassesAvailable" disabled>
                        No classes configured
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="gender">
                  Gender <span className="text-red-500">*</span>
                </Label>
                <Select
                  name="gender"
                  value={studentFormData.gender}
                  onValueChange={(value) =>
                    handleStudentSelectChange("gender", value)
                  }
                  required
                >
                  <SelectTrigger className="w-full mt-1 bg-gray-700 border-gray-600 text-black">
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-700 text-white border-gray-600">
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="joiningyear">
                  Joining Year <span className="text-red-500">*</span>
                </Label>
                <Select
                  name="joiningyear"
                  value={String(studentFormData.joiningyear)}
                  onValueChange={(value) =>
                    handleStudentSelectChange("joiningyear", Number(value))
                  }
                  required
                >
                  <SelectTrigger className="w-full mt-1 bg-gray-700 border-gray-600 text-black">
                    <SelectValue placeholder="Select year" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-700 text-white border-gray-600">
                    {years.map((year) => (
                      <SelectItem key={year} value={String(year)}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="dob">
                  Date of Birth <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="dob"
                  name="dob"
                  type="date"
                  value={studentFormData.dob}
                  onChange={handleStudentFormChange}
                  required
                  className="mt-1 bg-gray-700 border-gray-600 text-black"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="bloodgroup">Blood Group</Label>
                <Select
                  name="bloodgroup"
                  value={studentFormData.bloodgroup || "None"} // Allow empty string for placeholder
                  onValueChange={(value) =>
                    handleStudentSelectChange(
                      "bloodgroup",
                      value === "None" ? "" : value
                    )
                  }
                >
                  <SelectTrigger className="w-full mt-1 bg-gray-700 border-gray-600 text-black">
                    <SelectValue placeholder="Select blood group" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-700 text-white border-gray-600">
                    <SelectItem value="None">None</SelectItem>{" "}
                    {/* Explicit None option */}
                    {bloodGroups.map((bg) => (
                      <SelectItem key={bg} value={bg}>
                        {bg}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center space-x-2 pt-6">
                <Checkbox
                  id="bus"
                  name="bus"
                  checked={!!studentFormData.bus}
                  onCheckedChange={(checked) =>
                    handleStudentSelectChange("bus", !!checked)
                  }
                  className="data-[state=checked]:bg-teal-600 data-[state=checked]:border-teal-700 border-gray-600"
                />
                <Label htmlFor="bus">Uses Bus Transport</Label>
              </div>
            </div>
            <div>
              <Label htmlFor="parentname">
                Parent Name (Guardian) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="parentname"
                name="parentname"
                value={studentFormData.parentname}
                onChange={handleStudentFormChange}
                required
                className="mt-1 bg-gray-700 border-gray-600 text-black"
                placeholder="This name will be used for new parent record if creating one."
              />
            </div>
            <div>
              <Label htmlFor="address">Address</Label>
              <Textarea
                id="address"
                name="address"
                value={studentFormData.address}
                onChange={handleStudentFormChange}
                className="mt-1 bg-gray-700 border-gray-600 text-black"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  name="city"
                  value={studentFormData.city}
                  onChange={handleStudentFormChange}
                  className="mt-1 bg-gray-700 border-gray-600 text-black"
                />
              </div>
              <div>
                <Label htmlFor="state">State</Label>
                <Input
                  id="state"
                  name="state"
                  value={studentFormData.state}
                  onChange={handleStudentFormChange}
                  className="mt-1 bg-gray-700 border-gray-600 text-black"
                />
              </div>
              <div>
                <Label htmlFor="pincode">Pincode</Label>
                <Input
                  id="pincode"
                  name="pincode"
                  value={studentFormData.pincode}
                  onChange={handleStudentFormChange}
                  className="mt-1 bg-gray-700 border-gray-600 text-black"
                />
              </div>
            </div>
          </section>

          {/* Parent Details Section */}
          <section className="space-y-4 p-4 border border-gray-700 rounded-md">
            <h3 className="text-lg font-semibold text-teal-500">
              Parent Details
            </h3>
            {parentMode === "undecided" && (
              <div className="flex space-x-4">
                <Button
                  type="button"
                  onClick={() => setParentMode("new")}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Create New Parent
                </Button>
                <Button
                  type="button"
                  onClick={() => setParentMode("existing")}
                  className="bg-green-600 hover:bg-green-700"
                >
                  Link Existing Parent
                </Button>
              </div>
            )}

            {parentMode !== "undecided" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setParentMode("undecided");
                  setSelectedExistingParent(null);
                  setNewParentDetails(initialNewParentDetails);
                  setParentSearchQuery("");
                  setSearchedParents([]);
                }}
                className="mb-2 border-yellow-500 text-yellow-500 hover:bg-yellow-600 hover:text-white"
              >
                Change Parent Option
              </Button>
            )}

            {/* New Parent Form */}
            {parentMode === "new" && (
              <div className="space-y-4 p-3 border border-dashed border-blue-500 rounded-md">
                <h4 className="font-medium text-blue-400">
                  New Parent Information
                </h4>
                <div>
                  <Label htmlFor="nextParentIdDisplay">Parent ID (Auto)</Label>
                  <Input
                    id="nextParentIdDisplay"
                    type="text"
                    value={
                      isFetchingParentId
                        ? "Fetching..."
                        : nextParentIdToDisplay || "N/A"
                    }
                    readOnly
                    className="mt-1 bg-gray-600 border-gray-500 text-gray-300"
                  />
                </div>
                <p className="text-sm text-gray-400">
                  Parent Name will be taken from the Student Information
                  section:{" "}
                  <strong className="text-white">
                    {studentFormData.parentname ||
                      "(Please fill student's parent name above)"}
                  </strong>
                </p>
                <div>
                  <Label htmlFor="parentPhone">
                    Parent Phone <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="parentPhone"
                    name="phone"
                    type="tel"
                    value={newParentDetails.phone}
                    onChange={handleNewParentDetailsChange}
                    required
                    className="mt-1 bg-gray-700 border-gray-600 text-black"
                  />
                </div>
                <div>
                  <Label htmlFor="parentEmail">
                    Parent Email <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="parentEmail"
                    name="email"
                    type="email"
                    value={newParentDetails.email}
                    onChange={handleNewParentDetailsChange}
                    required
                    className="mt-1 bg-gray-700 border-gray-600 text-black"
                  />
                </div>
                <div className="pt-2 space-y-3">
                  <h5 className="font-medium text-blue-400">
                    Parent Login Credentials
                  </h5>
                  <div className="relative">
                    <Label htmlFor="parentPassword">
                      Password <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="parentPassword"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      value={newParentDetails.password}
                      onChange={handleNewParentDetailsChange}
                      required
                      className="mt-1 bg-gray-700 border-gray-600 text-black pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-1 top-7 text-gray-400 hover:text-white"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {" "}
                      {showPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}{" "}
                    </Button>
                  </div>
                  <div className="relative">
                    <Label htmlFor="parentConfirmPassword">
                      Confirm Password <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="parentConfirmPassword"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      value={newParentDetails.confirmPassword}
                      onChange={handleNewParentDetailsChange}
                      required
                      className="mt-1 bg-gray-700 border-gray-600 text-black pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-1 top-7 text-gray-400 hover:text-white"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                    >
                      {" "}
                      {showConfirmPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}{" "}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Existing Parent Form */}
            {parentMode === "existing" && (
              <div className="space-y-4 p-3 border border-dashed border-green-500 rounded-md">
                <h4 className="font-medium text-green-400">
                  Link Existing Parent
                </h4>
                <div className="flex items-center space-x-2">
                  <Input
                    type="search"
                    placeholder="Search by Parent ID, Name, Email, or Phone..."
                    value={parentSearchQuery}
                    onChange={(e) => setParentSearchQuery(e.target.value)}
                    className="flex-grow bg-gray-700 border-gray-600 text-black"
                  />
                  <Button
                    type="button"
                    onClick={handleParentSearch}
                    disabled={isSearchingParents || !parentSearchQuery.trim()}
                    className="bg-gray-600 hover:bg-gray-500"
                  >
                    <Search size={18} className="mr-1" />{" "}
                    {isSearchingParents ? "Searching..." : "Search"}
                  </Button>
                </div>
                {selectedExistingParent && (
                  <div className="p-2 bg-gray-700 rounded text-sm">
                    Selected:{" "}
                    <strong className="text-teal-400">
                      {selectedExistingParent.name}
                    </strong>{" "}
                    (ID: {selectedExistingParent.parentid}, Email:{" "}
                    {selectedExistingParent.email})
                    <Button
                      variant="link"
                      size="sm"
                      onClick={() => setSelectedExistingParent(null)}
                      className="ml-2 text-red-400 hover:text-red-300 p-0 h-auto"
                    >
                      Clear
                    </Button>
                  </div>
                )}
                {!selectedExistingParent && searchedParents.length > 0 && (
                  <ul className="max-h-40 overflow-y-auto border border-gray-600 rounded-md divide-y divide-gray-600">
                    {searchedParents.map((parent) => (
                      <li
                        key={parent.parentid}
                        className="p-2 hover:bg-gray-700 cursor-pointer flex justify-between items-center"
                        onClick={() => {
                          setSelectedExistingParent(parent);
                          setSearchedParents([]);
                        }}
                      >
                        <span>
                          {parent.name} (ID: {parent.parentid})
                        </span>
                        <span className="text-xs text-gray-400">
                          {parent.email}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {!selectedExistingParent &&
                  parentSearchQuery &&
                  !isSearchingParents &&
                  searchedParents.length === 0 && (
                    <p className="text-sm text-gray-400">
                      No parents found matching your search.
                    </p>
                  )}
              </div>
            )}
          </section>
        </form>
        <DialogFooter className="mt-4">
          <DialogClose asChild>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDialogClose}
            >
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="addStudentFormWithParent"
            disabled={
              isLoading ||
              isFetchingStudentId ||
              (parentMode === "new" && isFetchingParentId) ||
              (isFetchingClasses && availableManagedClasses.length === 0)
            }
            className="bg-teal-600 hover:bg-teal-700"
          >
            {isLoading ? "Saving..." : "Add Student"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
