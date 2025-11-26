"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { LogOut, User, Lock, Eye, EyeOff, Briefcase, FileText, PlusCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import TeacherService from "@/lib/api/teacher-service"
import AuthService from "@/lib/api/auth-service"
import ApplyLeaveForm from "@/components/teacher/settings/apply-leave-form"
import LeaveApplicationsList from "@/components/teacher/settings/leave-applications-list" // Import the new list

export default function SettingsPage() {
  const router = useRouter()

  // Profile state
  const [profileData, setProfileData] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    dateOfBirth: "",
    subjects: "",
    gender: "",
    bloodgroup: "",
    joiningyear: "",
    classteacherofsection: "",
  })

  // Password state
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  })

  // Password visibility state
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [activeTab, setActiveTab] = useState("profile") // Main tab
  const [activeLeaveSubTab, setActiveLeaveSubTab] = useState("apply") // Sub-tab for leave management
  const [refreshApplicationsKey, setRefreshApplicationsKey] = useState(0) // Key to trigger refresh

  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    fetchTeacherProfile()
  }, [])

  const fetchTeacherProfile = async () => {
    try {
      const profile = await TeacherService.getProfile()
      setProfileData({
        fullName: profile.name || "",
        email: profile.email || "",
        phone: profile.phone || "",
        address: profile.address || "",
        dateOfBirth: profile.dob || "",
        subjects: profile.subjects?.join(", ") || profile.subject || "",
        gender: profile.gender || "",
        bloodgroup: profile.bloodgroup || "",
        joiningyear: profile.joiningyear?.toString() || "",
        classteacherofsection: profile.classteacherofsection || "N/A",
      })
    } catch (error) {
      console.error("Error fetching profile:", error)
      toast.error("Failed to load profile data")
    }
  }

  const handleSignOut = () => {
    AuthService.logout()
    router.push("/")
  }

  const handlePasswordUpdate = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error("Passwords do not match!")
      return
    }
    if (passwordData.newPassword.length < 8) {
      toast.error("Password must be at least 8 characters long")
      return
    }
    setIsLoading(true)
    try {
      await AuthService.changePassword(passwordData.currentPassword, passwordData.newPassword)
      toast.success("Password updated successfully!")
      setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" })
    } catch (error: any) {
      console.error("Password update error:", error)
      toast.error(error.response?.data?.detail || "Failed to update password")
    } finally {
      setIsLoading(false)
    }
  }

  const handleLeaveApplied = () => {
    setActiveLeaveSubTab("applications")
    setRefreshApplicationsKey((prev) => prev + 1) // Increment key to trigger refresh in LeaveApplicationsList
  }

  return (
    <div className="w-full min-h-screen bg-[#1a1a1a] p-6 text-white">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Account Settings</h1>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Settings Navigation */}
          <div className="lg:col-span-1 bg-[#252525] rounded-lg overflow-hidden self-start">
            <div className="p-4 flex flex-col items-center border-b border-[#333]">
              <Avatar className="h-24 w-24 mb-4">
                <AvatarImage src="/placeholder.svg?height=96&width=96" alt="Profile" />
                <AvatarFallback className="bg-[#c33a62] text-white text-xl">
                  {profileData.fullName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
              <h2 className="font-medium text-lg">{profileData.fullName}</h2>
              <p className="text-gray-400 text-sm">Teacher</p>
            </div>
            <div className="p-2">
              <button
                className={`w-full text-left p-3 rounded-lg flex items-center transition-colors ${
                  activeTab === "profile" ? "bg-[#c33a62] text-white" : "text-gray-300 hover:bg-[#333]"
                }`}
                onClick={() => setActiveTab("profile")}
              >
                <User className="h-5 w-5 mr-3" />
                Profile Information
              </button>
              <button
                className={`w-full text-left p-3 rounded-lg flex items-center transition-colors ${
                  activeTab === "password" ? "bg-[#c33a62] text-white" : "text-gray-300 hover:bg-[#333]"
                }`}
                onClick={() => setActiveTab("password")}
              >
                <Lock className="h-5 w-5 mr-3" />
                Change Password
              </button>
              <button
                className={`w-full text-left p-3 rounded-lg flex items-center transition-colors ${
                  activeTab === "leave" ? "bg-[#c33a62] text-white" : "text-gray-300 hover:bg-[#333]"
                }`}
                onClick={() => setActiveTab("leave")}
              >
                <Briefcase className="h-5 w-5 mr-3" />
                Leave Management
              </button>
              <button
                className="w-full text-left p-3 rounded-lg flex items-center text-red-400 hover:bg-[#333] mt-4 transition-colors"
                onClick={handleSignOut}
              >
                <LogOut className="h-5 w-5 mr-3" />
                Logout
              </button>
            </div>
          </div>

          {/* Settings Content */}
          <div className="lg:col-span-3 bg-[#252525] rounded-lg overflow-hidden">
            {activeTab === "profile" && (
              <div className="p-6">
                <h2 className="text-xl font-semibold mb-6">Profile Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Profile fields rendered here as before */}
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <Label>Full Name</Label>
                      <div className="bg-[#1a1a1a] border border-[#444] rounded-md p-3">{profileData.fullName}</div>
                    </div>
                    <div className="space-y-1">
                      <Label>Email Address</Label>
                      <div className="bg-[#1a1a1a] border border-[#444] rounded-md p-3">{profileData.email}</div>
                    </div>
                    <div className="space-y-1">
                      <Label>Phone Number</Label>
                      <div className="bg-[#1a1a1a] border border-[#444] rounded-md p-3">{profileData.phone}</div>
                    </div>
                    <div className="space-y-1">
                      <Label>Gender</Label>
                      <div className="bg-[#1a1a1a] border border-[#444] rounded-md p-3">{profileData.gender}</div>
                    </div>
                    <div className="space-y-1">
                      <Label>Blood Group</Label>
                      <div className="bg-[#1a1a1a] border border-[#444] rounded-md p-3">
                        {profileData.bloodgroup || "N/A"}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <Label>Joining Year</Label>
                      <div className="bg-[#1a1a1a] border border-[#444] rounded-md p-3">{profileData.joiningyear}</div>
                    </div>
                    <div className="space-y-1">
                      <Label>Class Teacher Of</Label>
                      <div className="bg-[#1a1a1a] border border-[#444] rounded-md p-3">
                        {profileData.classteacherofsection}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label>Subjects</Label>
                      <div className="bg-[#1a1a1a] border border-[#444] rounded-md p-3">{profileData.subjects}</div>
                    </div>
                    <div className="space-y-1">
                      <Label>Address</Label>
                      <div className="bg-[#1a1a1a] border border-[#444] rounded-md p-3 min-h-[80px]">
                        {profileData.address || "N/A"}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "password" && (
              <div className="p-6">
                <h2 className="text-xl font-semibold mb-6">Change Password</h2>
                <div className="max-w-md mx-auto space-y-4">
                  {/* Password fields rendered here as before */}
                  <div className="space-y-1">
                    <Label htmlFor="currentPassword">Current Password</Label>
                    <div className="relative">
                      <Input
                        id="currentPassword"
                        type={showCurrentPassword ? "text" : "password"}
                        value={passwordData.currentPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                        className="bg-[#1a1a1a] border-[#444] pr-10"
                        placeholder="Enter current password"
                      />
                      <button
                        type="button"
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      >
                        {showCurrentPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="newPassword">New Password</Label>
                    <div className="relative">
                      <Input
                        id="newPassword"
                        type={showNewPassword ? "text" : "password"}
                        value={passwordData.newPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                        className="bg-[#1a1a1a] border-[#444] pr-10"
                        placeholder="Enter new password"
                      />
                      <button
                        type="button"
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                      >
                        {showNewPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="confirmPassword">Confirm New Password</Label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        value={passwordData.confirmPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                        className="bg-[#1a1a1a] border-[#444] pr-10"
                        placeholder="Confirm new password"
                      />
                      <button
                        type="button"
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      >
                        {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>
                  <div className="mt-6">
                    <Button
                      className="w-full bg-[#c33a62] hover:bg-[#a02e4f] text-white"
                      onClick={handlePasswordUpdate}
                      disabled={
                        !passwordData.currentPassword ||
                        !passwordData.newPassword ||
                        !passwordData.confirmPassword ||
                        isLoading
                      }
                    >
                      {isLoading ? "Updating..." : "Update Password"}
                    </Button>
                  </div>
                  <div className="text-sm text-gray-400 mt-4">
                    <p>Password requirements:</p>
                    <ul className="list-disc pl-5 mt-2 space-y-1">
                      <li>Minimum 8 characters long</li>
                      <li>At least one uppercase letter</li>
                      <li>At least one number</li>
                      <li>At least one special character</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "leave" && (
              <div className="p-6">
                <h2 className="text-xl font-semibold mb-6">Leave Management</h2>
                <Tabs value={activeLeaveSubTab} onValueChange={setActiveLeaveSubTab} className="w-full">
                  <TabsList className="grid w-full grid-cols-2 bg-[#1a1a1a] border border-[#444] p-1 rounded-lg">
                    <TabsTrigger
                      value="apply"
                      className="data-[state=active]:bg-[#c33a62] data-[state=active]:text-white rounded-md py-2 px-3 transition-colors"
                    >
                      <PlusCircle className="h-5 w-5 mr-2" /> Apply Leave
                    </TabsTrigger>
                    <TabsTrigger
                      value="applications"
                      className="data-[state=active]:bg-[#c33a62] data-[state=active]:text-white rounded-md py-2 px-3 transition-colors"
                    >
                      <FileText className="h-5 w-5 mr-2" /> My Applications
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="apply" className="mt-6">
                    <ApplyLeaveForm onLeaveApplied={handleLeaveApplied} />
                  </TabsContent>
                  <TabsContent value="applications" className="mt-6">
                    <LeaveApplicationsList key={refreshApplicationsKey} /> {/* Pass key here */}
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
