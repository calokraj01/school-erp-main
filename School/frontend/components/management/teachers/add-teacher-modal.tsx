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
  type TeacherCreatePayload,
  type TeacherProfile,
} from "@/lib/api/teacher-service";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { Eye, EyeOff } from "lucide-react";

interface AddTeacherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newTeacher: TeacherProfile) => void;
}

const initialFormData: TeacherCreatePayload = {
  name: "",
  gender: "Male",
  subject: "",
  classteacherofsection: "",
  joiningyear: new Date().getFullYear(),
  email: "",
  phone: "",
  bloodgroup: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  password: "", // Added password
};

export default function AddTeacherModal({
  isOpen,
  onClose,
  onSuccess,
}: AddTeacherModalProps) {
  const [formData, setFormData] =
    useState<TeacherCreatePayload>(initialFormData);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [nextTeacherId, setNextTeacherId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      setFormData(initialFormData);
      setConfirmPassword("");
      setShowPassword(false);
      setShowConfirmPassword(false);
      setErrors({});
      const fetchNextId = async () => {
        try {
          setIsLoading(true);
          const id = await TeacherService.getNextTeacherId();
          setNextTeacherId(id);
        } catch (error) {
          console.error("Failed to fetch next teacher ID", error);
          toast({
            variant: "destructive",
            title: "Error",
            description: "Could not fetch the next teacher ID.",
          });
          setNextTeacherId("Error");
        } finally {
          setIsLoading(false);
        }
      };
      fetchNextId();
    } else {
      setNextTeacherId(null);
    }
  }, [isOpen, toast]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = "Name is required.";
    if (!formData.gender) newErrors.gender = "Gender is required.";
    if (!formData.subject.trim())
      newErrors.subject = "Primary subject is required.";
    if (
      !formData.joiningyear ||
      isNaN(formData.joiningyear) ||
      formData.joiningyear < 1950 ||
      formData.joiningyear > new Date().getFullYear() + 5
    ) {
      newErrors.joiningyear = "Valid joining year is required.";
    }
    if (!formData.email.trim()) newErrors.email = "Email is required.";
    else if (!/\S+@\S+\.\S+/.test(formData.email))
      newErrors.email = "Email is invalid.";
    if (!formData.phone.trim()) newErrors.phone = "Phone number is required.";
    else if (!/^\d{10}$/.test(formData.phone))
      newErrors.phone = "Phone number must be 10 digits.";
    if (formData.pincode && !/^\d{6}$/.test(formData.pincode))
      newErrors.pincode = "Pincode must be 6 digits if provided.";

    // Password validation
    if (!formData.password) newErrors.password = "Password is required.";
    else if (formData.password.length < 6)
      newErrors.password = "Password must be at least 6 characters.";
    if (!confirmPassword)
      newErrors.confirmPassword = "Confirm password is required.";
    else if (formData.password && formData.password !== confirmPassword)
      newErrors.confirmPassword = "Passwords do not match.";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Please correct the errors in the form.",
      });
      return;
    }
    setIsLoading(true);
    try {
      const payload = {
        ...formData,
        joiningyear: Number(formData.joiningyear),
        classteacherofsection:
          formData.classteacherofsection?.trim() === ""
            ? null
            : formData.classteacherofsection,
        bloodgroup:
          formData.bloodgroup?.trim() === "" ? null : formData.bloodgroup,
      };
      const newTeacher = await TeacherService.createTeacher(payload);
      onSuccess(newTeacher);
      onClose();
    } catch (error: any) {
      console.error("Failed to add teacher", error);
      const errorMsg =
        error.response?.data?.detail ||
        "Could not add teacher. Please try again.";
      toast({ variant: "destructive", title: "Error", description: errorMsg });
    } finally {
      setIsLoading(false);
    }
  };

  const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[700px] bg-gray-800 border-gray-700 text-white max-h-[90vh] overflow-y-auto custom-scrollbar">
        <DialogHeader>
          <DialogTitle>Add New Teacher</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div>
            <Label
              htmlFor="nextTeacherId"
              className="text-sm font-medium text-gray-300"
            >
              Generated Teacher ID
            </Label>
            <Input
              id="nextTeacherId"
              value={
                nextTeacherId ||
                (isLoading && !nextTeacherId
                  ? "Fetching ID..."
                  : "Error fetching ID")
              }
              readOnly
              className="mt-1 bg-gray-700 border-gray-600 text-gray-300 cursor-not-allowed"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            {/* Personal Details Fields */}
            <div>
              <Label htmlFor="name">
                Full Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className={cn(
                  "mt-1 text-black",
                  errors.name && "border-red-500"
                )}
              />
              <p className="text-xs text-gray-400 mt-1">E.g., John Doe</p>
              {errors.name && (
                <p className="text-xs text-red-400 mt-1">{errors.name}</p>
              )}
            </div>
            <div>
              <Label htmlFor="gender">
                Gender <span className="text-red-500">*</span>
              </Label>
              <Select
                name="gender"
                value={formData.gender}
                onValueChange={(v) => handleSelectChange("gender", v)}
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
              <Label htmlFor="email">
                Email <span className="text-red-500">*</span>
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                className={cn(
                  "mt-1 text-black",
                  errors.email && "border-red-500"
                )}
              />
              <p className="text-xs text-gray-400 mt-1">
                E.g., teacher@example.com
              </p>
              {errors.email && (
                <p className="text-xs text-red-400 mt-1">{errors.email}</p>
              )}
            </div>
            <div>
              <Label htmlFor="phone">
                Phone Number <span className="text-red-500">*</span>
              </Label>
              <Input
                id="phone"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
                className={cn(
                  "mt-1 text-black",
                  errors.phone && "border-red-500"
                )}
              />
              <p className="text-xs text-gray-400 mt-1">
                E.g., 9876543210 (10 digits)
              </p>
              {errors.phone && (
                <p className="text-xs text-red-400 mt-1">{errors.phone}</p>
              )}
            </div>
            <div>
              <Label htmlFor="bloodgroup">Blood Group (Optional)</Label>
              <Select
                name="bloodgroup"
                value={formData.bloodgroup || "Select Blood Group"}
                onValueChange={(v) => handleSelectChange("bloodgroup", v)}
              >
                <SelectTrigger className="mt-1 text-black">
                  <SelectValue placeholder="Select Blood Group" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Select Blood Group">
                    Select Blood Group
                  </SelectItem>
                  {bloodGroups.map((g) => (
                    <SelectItem key={g} value={g}>
                      {g}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-400 mt-1">E.g., A+, O-</p>
            </div>

            {/* Professional Details Fields */}
            <div>
              <Label htmlFor="subject">
                Primary Subject <span className="text-red-500">*</span>
              </Label>
              <Input
                id="subject"
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                className={cn(
                  "mt-1 text-black",
                  errors.subject && "border-red-500"
                )}
              />
              <p className="text-xs text-gray-400 mt-1">E.g., Mathematics</p>
              {errors.subject && (
                <p className="text-xs text-red-400 mt-1">{errors.subject}</p>
              )}
            </div>
            <div>
              <Label htmlFor="joiningyear">
                Joining Year <span className="text-red-500">*</span>
              </Label>
              <Input
                id="joiningyear"
                name="joiningyear"
                type="number"
                value={formData.joiningyear}
                onChange={handleChange}
                className={cn(
                  "mt-1 text-black",
                  errors.joiningyear && "border-red-500"
                )}
              />
              <p className="text-xs text-gray-400 mt-1">E.g., 2023</p>
              {errors.joiningyear && (
                <p className="text-xs text-red-400 mt-1">
                  {errors.joiningyear}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="classteacherofsection">
                Class Teacher of Section (Optional)
              </Label>
              <Input
                id="classteacherofsection"
                name="classteacherofsection"
                value={formData.classteacherofsection || ""}
                onChange={handleChange}
                className="mt-1 text-black"
              />
              <p className="text-xs text-gray-400 mt-1">
                E.g., 10A (Leave blank if none)
              </p>
            </div>
          </div>

          {/* Address Details */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="address">Address (Optional)</Label>
              <Input
                id="address"
                name="address"
                value={formData.address || ""}
                onChange={handleChange}
                className="mt-1 text-black"
              />
              <p className="text-xs text-gray-400 mt-1">
                E.g., 123 Main St, Apt 4B
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4">
              <div>
                <Label htmlFor="city">City (Optional)</Label>
                <Input
                  id="city"
                  name="city"
                  value={formData.city || ""}
                  onChange={handleChange}
                  className="mt-1 text-black"
                />
                <p className="text-xs text-gray-400 mt-1">E.g., New York</p>
              </div>
              <div>
                <Label htmlFor="state">State (Optional)</Label>
                <Input
                  id="state"
                  name="state"
                  value={formData.state || ""}
                  onChange={handleChange}
                  className="mt-1 text-black"
                />
                <p className="text-xs text-gray-400 mt-1">E.g., NY</p>
              </div>
              <div>
                <Label htmlFor="pincode">Pincode (Optional)</Label>
                <Input
                  id="pincode"
                  name="pincode"
                  value={formData.pincode || ""}
                  onChange={handleChange}
                  className={cn(
                    "mt-1 text-black",
                    errors.pincode && "border-red-500"
                  )}
                />
                <p className="text-xs text-gray-400 mt-1">
                  E.g., 10001 (6 digits)
                </p>
                {errors.pincode && (
                  <p className="text-xs text-red-400 mt-1">{errors.pincode}</p>
                )}
              </div>
            </div>
          </div>

          {/* Credentials Section */}
          <div className="pt-4 border-t border-gray-700">
            <h3 className="text-lg font-medium text-gray-200 mb-3">
              Credentials
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              <div className="relative">
                <Label htmlFor="password">
                  Password <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password || ""}
                  onChange={handleChange}
                  className={cn(
                    "mt-1 text-black pr-10",
                    errors.password && "border-red-500"
                  )}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-1 top-7 text-black hover:bg-gray-200"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {" "}
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}{" "}
                </Button>
                <p className="text-xs text-gray-400 mt-1">Min. 6 characters.</p>
                {errors.password && (
                  <p className="text-xs text-red-400 mt-1">{errors.password}</p>
                )}
              </div>
              <div className="relative">
                <Label htmlFor="confirmPassword">
                  Confirm Password <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword)
                      setErrors((prev) => ({ ...prev, confirmPassword: "" }));
                  }}
                  className={cn(
                    "mt-1 text-black pr-10",
                    errors.confirmPassword && "border-red-500"
                  )}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-1 top-7 text-black hover:bg-gray-200"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {" "}
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}{" "}
                </Button>
                {errors.confirmPassword && (
                  <p className="text-xs text-red-400 mt-1">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>
            </div>
            <p className="text-sm text-gray-400 mt-3">
              Username will be auto-generated as: `teacher_{"{teacher_id}"}`
              (e.g., teacher_t00001).
            </p>
          </div>

          <DialogFooter className="mt-6">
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
              {isLoading ? "Adding..." : "Add Teacher"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
