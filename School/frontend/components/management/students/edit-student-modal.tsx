"use client";

import type React from "react";
import { useState, useEffect, type FormEvent } from "react";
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
  type Student,
  type StudentUpdate,
} from "@/lib/api/student-service";
import { useToast } from "@/components/ui/use-toast";
import { Checkbox } from "@/components/ui/checkbox";

interface EditStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedStudent: Student) => void;
  student: Student | null;
}

export default function EditStudentModal({
  isOpen,
  onClose,
  onSuccess,
  student,
}: EditStudentModalProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState<Partial<StudentUpdate>>({});
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (student) {
      setFormData({
        rollno: student.rollno ?? "",
        name: student.name ?? "",
        gender: student.gender ?? "Male",
        class_: student.class_ ?? "",
        joiningyear: student.joiningyear ?? new Date().getFullYear(),
        bus: student.bus ?? false,
        bloodgroup: student.bloodgroup ?? "",
        dob: student.dob
          ? new Date(student.dob).toISOString().split("T")[0]
          : "",
        parentname: student.parentname ?? "",
        address: student.address ?? "",
        city: student.city ?? "",
        state: student.state ?? "",
        pincode: student.pincode ?? "",
        quarterlytotalmarks: student.quarterlytotalmarks ?? 0,
        quarterlypercentage: student.quarterlypercentage ?? 0,
        halfyearlytotalmarks: student.halfyearlytotalmarks ?? 0,
        halfyearlypercentage: student.halfyearlypercentage ?? 0,
        annualtotalmarks: student.annualtotalmarks ?? 0,
        annualpercentage: student.annualpercentage ?? 0,
      });
    }
  }, [student]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    const isNumericField = [
      "joiningyear",
      "quarterlytotalmarks",
      "quarterlypercentage",
      "halfyearlytotalmarks",
      "halfyearlypercentage",
      "annualtotalmarks",
      "annualpercentage",
    ].includes(name);

    if (type === "checkbox") {
      setFormData((prev) => ({
        ...prev,
        [name]: (e.target as HTMLInputElement).checked,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: isNumericField && value !== "" ? Number(value) : value,
      }));
    }
  };

  const handleSelectChange = (
    name: keyof StudentUpdate,
    value: string | boolean | number
  ) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!student) return;
    setIsLoading(true);
    try {
      const payload: StudentUpdate = {
        ...formData,
        joiningyear: formData.joiningyear
          ? Number(formData.joiningyear)
          : undefined,
        quarterlytotalmarks: formData.quarterlytotalmarks
          ? Number(formData.quarterlytotalmarks)
          : undefined,
        quarterlypercentage: formData.quarterlypercentage
          ? Number(formData.quarterlypercentage)
          : undefined,
        halfyearlytotalmarks: formData.halfyearlytotalmarks
          ? Number(formData.halfyearlytotalmarks)
          : undefined,
        halfyearlypercentage: formData.halfyearlypercentage
          ? Number(formData.halfyearlypercentage)
          : undefined,
        annualtotalmarks: formData.annualtotalmarks
          ? Number(formData.annualtotalmarks)
          : undefined,
        annualpercentage: formData.annualpercentage
          ? Number(formData.annualpercentage)
          : undefined,
      };
      const updatedStudent = await StudentService.updateStudent(
        student.studentid,
        payload
      );
      onSuccess(updatedStudent);
    } catch (error) {
      console.error("Failed to update student:", error);
      toast({
        title: "Error updating student",
        description:
          (error as Error)?.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 20 }, (_, i) => currentYear - i);

  if (!student) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] bg-gray-850 border-gray-700 text-white">
        <DialogHeader>
          <DialogTitle className="text-teal-400">
            Edit Student: {student.name}
          </DialogTitle>
        </DialogHeader>
        <form
          onSubmit={handleSubmit}
          className="space-y-4 py-2 max-h-[70vh] overflow-y-auto custom-scrollbar pr-2"
        >
          <div>
            <Label htmlFor="editStudentIdDisplay">Student ID</Label>
            <Input
              id="editStudentIdDisplay"
              type="text"
              value={student.studentid}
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
                value={formData.name || ""}
                onChange={handleChange}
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
                value={formData.rollno || ""}
                onChange={handleChange}
                required
                className="mt-1 bg-gray-700 border-gray-600 text-black"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="gender">
                Gender <span className="text-red-500">*</span>
              </Label>
              <Select
                name="gender"
                value={formData.gender || "Male"}
                onValueChange={(value) => handleSelectChange("gender", value)}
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
            <div>
              <Label htmlFor="class_">
                Class <span className="text-red-500">*</span>
              </Label>
              <Input
                id="class_"
                name="class_"
                value={formData.class_ || ""}
                onChange={handleChange}
                required
                className="mt-1 bg-gray-700 border-gray-600 text-black"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="joiningyear">
                Joining Year <span className="text-red-500">*</span>
              </Label>
              <Select
                name="joiningyear"
                value={String(formData.joiningyear || currentYear)}
                onValueChange={(value) =>
                  handleSelectChange("joiningyear", Number(value))
                }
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
                value={formData.dob || ""}
                onChange={handleChange}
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
                value={formData.bloodgroup || ""}
                onValueChange={(value) =>
                  handleSelectChange("bloodgroup", value)
                }
              >
                <SelectTrigger className="w-full mt-1 bg-gray-700 border-gray-600 text-black">
                  <SelectValue placeholder="Select blood group" />
                </SelectTrigger>
                <SelectContent className="bg-gray-700 text-white border-gray-600">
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
                checked={formData.bus || false}
                onCheckedChange={(checked) =>
                  handleSelectChange("bus", !!checked)
                }
                className="data-[state=checked]:bg-teal-600 data-[state=checked]:border-teal-700 border-gray-600"
              />
              <Label htmlFor="bus">Uses Bus Transport</Label>
            </div>
          </div>

          <div>
            <Label htmlFor="parentname">
              Parent Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="parentname"
              name="parentname"
              value={formData.parentname || ""}
              onChange={handleChange}
              required
              className="mt-1 bg-gray-700 border-gray-600 text-black"
            />
          </div>

          <div>
            <Label htmlFor="address">
              Address <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="address"
              name="address"
              value={formData.address || ""}
              onChange={handleChange}
              required
              className="mt-1 bg-gray-700 border-gray-600 text-black"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="city">
                City <span className="text-red-500">*</span>
              </Label>
              <Input
                id="city"
                name="city"
                value={formData.city || ""}
                onChange={handleChange}
                required
                className="mt-1 bg-gray-700 border-gray-600 text-black"
              />
            </div>
            <div>
              <Label htmlFor="state">
                State <span className="text-red-500">*</span>
              </Label>
              <Input
                id="state"
                name="state"
                value={formData.state || ""}
                onChange={handleChange}
                required
                className="mt-1 bg-gray-700 border-gray-600 text-black"
              />
            </div>
            <div>
              <Label htmlFor="pincode">
                Pincode <span className="text-red-500">*</span>
              </Label>
              <Input
                id="pincode"
                name="pincode"
                value={formData.pincode || ""}
                onChange={handleChange}
                required
                className="mt-1 bg-gray-700 border-gray-600 text-black"
              />
            </div>
          </div>

          <h4 className="text-md font-semibold text-teal-400 mt-6 mb-2">
            Performance Metrics
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="quarterlytotalmarks">Quarterly Total Marks</Label>
              <Input
                id="quarterlytotalmarks"
                name="quarterlytotalmarks"
                type="number"
                step="0.01"
                value={formData.quarterlytotalmarks ?? ""}
                onChange={handleChange}
                className="mt-1 bg-gray-700 border-gray-600 text-black"
              />
            </div>
            <div>
              <Label htmlFor="quarterlypercentage">Quarterly Percentage</Label>
              <Input
                id="quarterlypercentage"
                name="quarterlypercentage"
                type="number"
                step="0.01"
                value={formData.quarterlypercentage ?? ""}
                onChange={handleChange}
                className="mt-1 bg-gray-700 border-gray-600 text-black"
              />
            </div>
            <div>
              <Label htmlFor="halfyearlytotalmarks">
                Half-Yearly Total Marks
              </Label>
              <Input
                id="halfyearlytotalmarks"
                name="halfyearlytotalmarks"
                type="number"
                step="0.01"
                value={formData.halfyearlytotalmarks ?? ""}
                onChange={handleChange}
                className="mt-1 bg-gray-700 border-gray-600 text-black"
              />
            </div>
            <div>
              <Label htmlFor="halfyearlypercentage">
                Half-Yearly Percentage
              </Label>
              <Input
                id="halfyearlypercentage"
                name="halfyearlypercentage"
                type="number"
                step="0.01"
                value={formData.halfyearlypercentage ?? ""}
                onChange={handleChange}
                className="mt-1 bg-gray-700 border-gray-600 text-black"
              />
            </div>
            <div>
              <Label htmlFor="annualtotalmarks">Annual Total Marks</Label>
              <Input
                id="annualtotalmarks"
                name="annualtotalmarks"
                type="number"
                step="0.01"
                value={formData.annualtotalmarks ?? ""}
                onChange={handleChange}
                className="mt-1 bg-gray-700 border-gray-600 text-black"
              />
            </div>
            <div>
              <Label htmlFor="annualpercentage">Annual Percentage</Label>
              <Input
                id="annualpercentage"
                name="annualpercentage"
                type="number"
                step="0.01"
                value={formData.annualpercentage ?? ""}
                onChange={handleChange}
                className="mt-1 bg-gray-700 border-gray-600 text-black"
              />
            </div>
          </div>
        </form>
        <DialogFooter className="mt-2">
          <DialogClose asChild>
            <Button type="button" variant="destructive">
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="submit"
            onClick={handleSubmit}
            disabled={isLoading}
            className="bg-teal-600 hover:bg-teal-700"
          >
            {isLoading ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
