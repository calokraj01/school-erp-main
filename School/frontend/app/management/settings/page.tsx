"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Mail, Phone, Lock, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import AuthService, {
  type UserInfo as AuthUserInfo,
} from "@/lib/api/auth-service";

interface ManagementProfileDisplay {
  fullName: string;
  email: string;
  phone: string;
  role: string;
  avatarFallback: string;
}

export default function SettingsPage() {
  const router = useRouter();
  const [profileData, setProfileData] =
    useState<ManagementProfileDisplay | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      setIsLoadingProfile(true);
      try {
        const user: AuthUserInfo = await AuthService.getProfile(); // Fetches from /auth/me
        if (user && user.role === "management") {
          setProfileData({
            fullName: user.name || "N/A",
            email: user.email || "N/A",
            phone: user.phone || "N/A",
            role: user.role,
            avatarFallback: (user.name || "M")
              .split(" ")
              .map((n) => n[0])
              .join("")
              .toUpperCase(),
          });
        } else {
          toast.error(
            "Failed to load profile or not authorized as management."
          );
          router.push("/management/dashboard");
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
        toast.error("Failed to load your profile data.");
        // Consider redirecting or showing a more specific error message
      } finally {
        setIsLoadingProfile(false);
      }
    };
    fetchProfile();
  }, [router]);

  const handlePasswordUpdate = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error("New passwords do not match!");
      return;
    }
    if (!passwordData.currentPassword || !passwordData.newPassword) {
      toast.error("All password fields are required.");
      return;
    }
    if (passwordData.newPassword.length < 8) {
      toast.error("New password must be at least 8 characters long.");
      return;
    }
    // Add more password policy checks if needed (uppercase, number, special char)

    setIsUpdatingPassword(true);
    try {
      await AuthService.changePassword(
        passwordData.currentPassword,
        passwordData.newPassword
      );
      toast.success("Password updated successfully!");
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (error: any) {
      console.error("Error updating password:", error);
      const errorMessage =
        error.response?.data?.detail ||
        "Failed to update password. Please try again.";
      toast.error(errorMessage);
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  if (isLoadingProfile) {
    return (
      <div className="flex h-full items-center justify-center bg-[#1a1a1a]">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-teal-500 border-t-transparent"></div>
        <p className="ml-4 text-white">Loading profile...</p>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="flex h-full items-center justify-center bg-[#1a1a1a] text-white">
        <p>Could not load profile data. Please try logging out and back in.</p>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#111827", color: "#fff" }}>
      <div style={{ margin: 12 }}>
        {/* Settings Interface */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 h-full overflow-auto p-4 md:p-6">
          {/* Profile Display & Avatar (Read-only) */}
          <div className="md:col-span-1 bg-[#252525] rounded-lg overflow-hidden h-fit sticky top-6">
            <div className="p-6 flex flex-col items-center border-b border-[#333]">
              <Avatar className="h-28 w-28 mb-4 ring-2 ring-teal-500">
                <AvatarImage
                  src={`/placeholder.svg?width=112&height=112&text=${profileData.avatarFallback}`}
                  alt={profileData.fullName}
                />
                <AvatarFallback className="bg-teal-600 text-white text-4xl font-semibold">
                  {profileData.avatarFallback}
                </AvatarFallback>
              </Avatar>
              <h2 className="font-semibold text-xl text-center">
                {profileData.fullName}
              </h2>
              <p className="text-gray-400 text-sm capitalize">
                {profileData.role}
              </p>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center">
                <Mail className="w-5 h-5 mr-3 text-teal-400 flex-shrink-0" />
                <div>
                  <Label className="text-xs text-gray-500">Email</Label>
                  <p className="text-sm break-all">{profileData.email}</p>
                </div>
              </div>
              <div className="flex items-center">
                <Phone className="w-5 h-5 mr-3 text-teal-400 flex-shrink-0" />
                <div>
                  <Label className="text-xs text-gray-500">Phone</Label>
                  <p className="text-sm">{profileData.phone}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Change Password Section */}
          <div className="md:col-span-3 bg-[#252525] rounded-lg overflow-hidden h-fit p-6 md:p-8">
            <h2 className="text-2xl font-semibold mb-8 flex items-center">
              <Lock className="h-6 w-6 mr-3 text-teal-500" />
              Change Password
            </h2>
            <div className="max-w-lg space-y-6">
              {" "}
              {/* Increased max-width and spacing */}
              <div className="space-y-2">
                <Label htmlFor="currentPassword">Current Password</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      currentPassword: e.target.value,
                    })
                  }
                  className="bg-[#1e1e1e] border-[#444] text-white placeholder-gray-500 focus:ring-teal-500 focus:border-teal-500"
                  placeholder="Enter your current password"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="newPassword">New Password</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      newPassword: e.target.value,
                    })
                  }
                  className="bg-[#1e1e1e] border-[#444] text-white placeholder-gray-500 focus:ring-teal-500 focus:border-teal-500"
                  placeholder="Enter new password"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm New Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      confirmPassword: e.target.value,
                    })
                  }
                  className="bg-[#1e1e1e] border-[#444] text-white placeholder-gray-500 focus:ring-teal-500 focus:border-teal-500"
                  placeholder="Confirm new password"
                />
              </div>
              <div className="pt-2">
                {" "}
                {/* Added padding top */}
                <Button
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white py-3 text-base font-semibold" // Made button larger
                  onClick={handlePasswordUpdate}
                  disabled={
                    isUpdatingPassword ||
                    !passwordData.currentPassword ||
                    !passwordData.newPassword ||
                    !passwordData.confirmPassword
                  }
                >
                  {isUpdatingPassword ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  ) : (
                    <Save className="h-5 w-5 mr-2" />
                  )}
                  {isUpdatingPassword ? "Updating..." : "Update Password"}
                </Button>
              </div>
              <div className="text-sm text-gray-400 mt-6">
                <p className="font-medium mb-1">Password requirements:</p>
                <ul className="list-disc list-inside space-y-1 text-gray-500">
                  <li>Minimum 8 characters long</li>
                  <li>At least one uppercase letter (A-Z)</li>
                  <li>At least one lowercase letter (a-z)</li>
                  <li>At least one number (0-9)</li>
                  <li>At least one special character (e.g., !@#$%^&*)</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
