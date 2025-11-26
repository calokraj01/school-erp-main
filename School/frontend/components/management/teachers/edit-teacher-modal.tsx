"use client";

import type React from "react";

import { useEffect, useState } from "react";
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
import TeacherService, {
  type TeacherProfile,
  type TeacherUpdatePayload,
} from "@/lib/api/teacher-service";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

interface EditTeacherModalProps {
  isOpen: boolean;
  onClose: () => void;
  teacher: TeacherProfile | null;
  onSuccess: (updatedTeacher: TeacherProfile) => void; // Changed from onTeacherUpdated
}

export default function EditTeacherModal({
  isOpen,
  onClose,
  teacher,
  onSuccess,
}: EditTeacherModalProps) {
  const [formData, setFormData] = useState<Partial<TeacherUpdatePayload>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { toast } = useToast();

  useEffect(() => {
    if (teacher && isOpen) {
      setFormData({
        name: teacher.name,
        gender: teacher.gender,
        subject: teacher.subject,
        classteacherofsection: teacher.classteacherofsection || "",
        joiningyear: teacher.joiningyear,
        email: teacher.email,
        phone: teacher.phone,
        bloodgroup: teacher.bloodgroup || "",
        address: teacher.address || "",
        city: teacher.city || "",
        state: teacher.state || "",
        pincode: teacher.pincode || "",
      });
      setErrors({});
    }
  }, [teacher, isOpen]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.name?.trim()) newErrors.name = "Name is required.";
    if (!formData.gender) newErrors.gender = "Gender is required.";
    if (!formData.subject?.trim())
      newErrors.subject = "Primary subject is required.";
    if (
      !formData.joiningyear ||
      isNaN(Number(formData.joiningyear)) ||
      Number(formData.joiningyear) < 1950 ||
      Number(formData.joiningyear) > new Date().getFullYear() + 1
    ) {
      newErrors.joiningyear = "Valid joining year is required.";
    }
    if (!formData.email?.trim()) {
      newErrors.email = "Email is required.";
    } else if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Email is invalid.";
    }
    if (!formData.phone?.trim()) {
      newErrors.phone = "Phone number is required.";
    } else if (formData.phone && !/^\d{10}$/.test(formData.phone)) {
      newErrors.phone = "Phone number must be 10 digits.";
    }
    if (formData.pincode && !/^\d{6}$/.test(formData.pincode)) {
      newErrors.pincode = "Pincode must be 6 digits if provided.";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacher || !validateForm()) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Please correct the errors in the form.",
      });
      return;
    }
    setIsLoading(true);
    try {
      const payload: TeacherUpdatePayload = {
        ...formData,
        joiningyear: Number(formData.joiningyear),
        classteacherofsection:
          formData.classteacherofsection?.trim() === ""
            ? null
            : formData.classteacherofsection,
        bloodgroup:
          formData.bloodgroup?.trim() === "" ? null : formData.bloodgroup,
        address: formData.address?.trim() === "" ? null : formData.address,
        city: formData.city?.trim() === "" ? null : formData.city,
        state: formData.state?.trim() === "" ? null : formData.state,
        pincode: formData.pincode?.trim() === "" ? null : formData.pincode,
      };
      const updatedTeacher = await TeacherService.updateTeacher(
        teacher.teacherid,
        payload
      ); // Assuming updateTeacher returns the updated teacher
      onSuccess(updatedTeacher); // Call onSuccess with the updated teacher data
      onClose();
    } catch (error: any) {
      console.error("Failed to update teacher", error);
      const errorMsg =
        error.response?.data?.detail ||
        "Could not update teacher. Please try again.";
      toast({
        variant: "destructive",
        title: "Error",
        description: errorMsg,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] bg-gray-800 border-gray-700 text-white max-h-[90vh] overflow-y-auto custom-scrollbar">
        <DialogHeader>
          <DialogTitle>Edit Teacher (ID: {teacher?.teacherid})</DialogTitle>
        </DialogHeader>
        {teacher && (
          <form onSubmit={handleSubmit} className="grid gap-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-name">
                  Full Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="edit-name"
                  name="name"
                  value={formData.name || ""}
                  onChange={handleChange}
                  className={cn(
                    "mt-1 text-black",
                    errors.name && "border-red-500"
                  )}
                />
                {errors.name && (
                  <p className="text-xs text-red-400 mt-1">{errors.name}</p>
                )}
              </div>
              <div>
                <Label htmlFor="edit-gender">
                  Gender <span className="text-red-500">*</span>
                </Label>
                <Select
                  name="gender"
                  value={formData.gender || "Select Gender"}
                  onValueChange={(value) => handleSelectChange("gender", value)}
                >
                  <SelectTrigger
                    className={cn(
                      "mt-1 text-black",
                      errors.gender && "border-red-500"
                    )}
                  >
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
                {errors.gender && (
                  <p className="text-xs text-red-400 mt-1">{errors.gender}</p>
                )}
              </div>
              <div>
                <Label htmlFor="edit-subject">
                  Primary Subject <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="edit-subject"
                  name="subject"
                  value={formData.subject || ""}
                  onChange={handleChange}
                  className={cn(
                    "mt-1 text-black",
                    errors.subject && "border-red-500"
                  )}
                />
                {errors.subject && (
                  <p className="text-xs text-red-400 mt-1">{errors.subject}</p>
                )}
              </div>
              <div>
                <Label htmlFor="edit-classteacherofsection">
                  Class Teacher of Section (Optional)
                </Label>
                <Input
                  id="edit-classteacherofsection"
                  name="classteacherofsection"
                  value={formData.classteacherofsection || ""}
                  onChange={handleChange}
                  className="mt-1 text-black"
                />
              </div>
              <div>
                <Label htmlFor="edit-joiningyear">
                  Joining Year <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="edit-joiningyear"
                  name="joiningyear"
                  type="number"
                  value={formData.joiningyear || ""}
                  onChange={handleChange}
                  className={cn(
                    "mt-1 text-black",
                    errors.joiningyear && "border-red-500"
                  )}
                />
                {errors.joiningyear && (
                  <p className="text-xs text-red-400 mt-1">
                    {errors.joiningyear}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="edit-email">
                  Email <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="edit-email"
                  name="email"
                  type="email"
                  value={formData.email || ""}
                  onChange={handleChange}
                  className={cn(
                    "mt-1 text-black",
                    errors.email && "border-red-500"
                  )}
                />
                {errors.email && (
                  <p className="text-xs text-red-400 mt-1">{errors.email}</p>
                )}
              </div>
              <div>
                <Label htmlFor="edit-phone">
                  Phone Number <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="edit-phone"
                  name="phone"
                  type="tel"
                  value={formData.phone || ""}
                  onChange={handleChange}
                  className={cn(
                    "mt-1 text-black",
                    errors.phone && "border-red-500"
                  )}
                />
                {errors.phone && (
                  <p className="text-xs text-red-400 mt-1">{errors.phone}</p>
                )}
              </div>
              <div>
                <Label htmlFor="edit-bloodgroup">Blood Group (Optional)</Label>
                <Select
                  name="bloodgroup"
                  value={formData.bloodgroup || "Select Blood Group"}
                  onValueChange={(value) =>
                    handleSelectChange(
                      "bloodgroup",
                      value === "Select Blood Group" ? "" : value
                    )
                  }
                >
                  <SelectTrigger className="mt-1 text-black">
                    <SelectValue placeholder="Select Blood Group" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Select Blood Group">
                      Select Blood Group
                    </SelectItem>
                    {bloodGroups.map((group) => (
                      <SelectItem key={group} value={group}>
                        {group}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="edit-address">Address (Optional)</Label>
              <Input
                id="edit-address"
                name="address"
                value={formData.address || ""}
                onChange={handleChange}
                className="mt-1 text-black"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="edit-city">City (Optional)</Label>
                <Input
                  id="edit-city"
                  name="city"
                  value={formData.city || ""}
                  onChange={handleChange}
                  className="mt-1 text-black"
                />
              </div>
              <div>
                <Label htmlFor="edit-state">State (Optional)</Label>
                <Input
                  id="edit-state"
                  name="state"
                  value={formData.state || ""}
                  onChange={handleChange}
                  className="mt-1 text-black"
                />
              </div>
              <div>
                <Label htmlFor="edit-pincode">Pincode (Optional)</Label>
                <Input
                  id="edit-pincode"
                  name="pincode"
                  value={formData.pincode || ""}
                  onChange={handleChange}
                  className={cn(
                    "mt-1 text-black",
                    errors.pincode && "border-red-500"
                  )}
                />
                {errors.pincode && (
                  <p className="text-xs text-red-400 mt-1">{errors.pincode}</p>
                )}
              </div>
            </div>
            <DialogFooter className="mt-4">
              <DialogClose asChild>
                <Button type="button" variant="destructive" onClick={onClose}>
                  Cancel
                </Button>
              </DialogClose>
              <Button
                type="submit"
                disabled={isLoading}
                className="bg-teal-600 hover:bg-teal-700"
              >
                {isLoading ? "Updating..." : "Update Teacher"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
