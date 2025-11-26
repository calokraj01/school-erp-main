"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  UserPlus,
  Edit,
  Trash2,
  KeyRound,
  Eye,
  EyeOff,
  Users,
  RefreshCw,
} from "lucide-react";
import {
  managementService,
  type Manager,
  type CreateManagerData,
} from "@/lib/api/management-service";
import { useToast } from "@/hooks/use-toast";

export default function CreateManagerPage() {
  const [managers, setManagers] = useState<Manager[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] =
    useState(false);
  const [selectedManager, setSelectedManager] = useState<Manager | null>(null);
  const [nextId, setNextId] = useState("");
  const [nextUsername, setNextUsername] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const { toast } = useToast();

  // Form states
  const [newManager, setNewManager] = useState({
    name: "",
    email: "",
    phoneno: "",
    password: "",
    confirmPassword: "",
  });

  const [editManager, setEditManager] = useState({
    name: "",
    email: "",
    phoneno: "",
  });

  const [resetPassword, setResetPassword] = useState({
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    fetchManagers();
  }, []);

  const fetchManagers = async () => {
    try {
      setLoading(true);
      console.log("Fetching managers...");
      const managersData = await managementService.getAllManagers();
      console.log("Received managers data:", managersData);
      console.log("Number of managers:", managersData.length);
      setManagers(managersData);
    } catch (error) {
      console.error("Error fetching managers:", error);
      toast();
    } finally {
      setLoading(false);
    }
  };

  const fetchNextId = async () => {
    try {
      const { next_id, username } = await managementService.getNextManagerId();
      console.log("Next ID:", next_id, "Username:", username);
      setNextId(next_id);
      setNextUsername(username);
    } catch (error) {
      toast();
    }
  };

  const handleAddManager = async () => {
    if (
      !newManager.name ||
      !newManager.email ||
      !newManager.phoneno ||
      !newManager.password
    ) {
      toast();
      return;
    }

    if (newManager.password !== newManager.confirmPassword) {
      toast();
      return;
    }

    if (newManager.password.length < 6) {
      toast();
      return;
    }

    if (!/^\d{10}$/.test(newManager.phoneno)) {
      toast();
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newManager.email)) {
      toast();
      return;
    }

    try {
      const managerData: CreateManagerData = {
        username: nextUsername, // Removed managementid - it will be auto-generated
        name: newManager.name,
        email: newManager.email,
        phoneno: newManager.phoneno,
        password: newManager.password,
      };

      await managementService.createManager(managerData);

      toast();

      setIsAddModalOpen(false);
      setNewManager({
        name: "",
        email: "",
        phoneno: "",
        password: "",
        confirmPassword: "",
      });
      fetchManagers();
    } catch (error) {
      toast();
    }
  };

  const handleEditManager = async () => {
    if (
      !selectedManager ||
      !editManager.name ||
      !editManager.email ||
      !editManager.phoneno
    ) {
      toast();
      return;
    }

    if (!/^\d{10}$/.test(editManager.phoneno)) {
      toast();
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editManager.email)) {
      toast();
      return;
    }

    try {
      await managementService.updateManager(
        selectedManager.managementid,
        editManager
      );

      toast();

      setIsEditModalOpen(false);
      setSelectedManager(null);
      fetchManagers();
    } catch (error) {
      toast();
    }
  };

  const handleDeleteManager = async (manager: Manager) => {
    try {
      await managementService.deleteManager(manager.managementid);

      toast();

      fetchManagers();
    } catch (error) {
      toast();
    }
  };

  const handleResetPassword = async () => {
    if (!selectedManager || !resetPassword.newPassword) {
      toast();
      return;
    }

    if (resetPassword.newPassword !== resetPassword.confirmPassword) {
      toast();
      return;
    }

    if (resetPassword.newPassword.length < 6) {
      toast();
      return;
    }

    try {
      await managementService.resetManagerPassword(
        selectedManager.managementid,
        resetPassword.newPassword
      );

      toast();

      setIsResetPasswordModalOpen(false);
      setSelectedManager(null);
      setResetPassword({
        newPassword: "",
        confirmPassword: "",
      });
    } catch (error) {
      toast();
    }
  };

  const openEditModal = (manager: Manager) => {
    setSelectedManager(manager);
    setEditManager({
      name: manager.name,
      email: manager.email,
      phoneno: manager.phoneno,
    });
    setIsEditModalOpen(true);
  };

  const openResetPasswordModal = (manager: Manager) => {
    setSelectedManager(manager);
    setResetPassword({
      newPassword: "",
      confirmPassword: "",
    });
    setIsResetPasswordModalOpen(true);
  };

  const openAddModal = () => {
    fetchNextId();
    setIsAddModalOpen(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-100">
            Manager Management
          </h1>
          <p className="text-gray-300 mt-1">
            Create and manage management users
          </p>
          <div className="flex flex-col gap-2 w-full mt-4 sm:hidden">
            <Button
              onClick={fetchManagers}
              variant="outline"
              className="w-full flex items-center gap-2 text-black"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
            <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
              <DialogTrigger asChild>
                <Button
                  onClick={openAddModal}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add Manager
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-purple-700 bg-clip-text text-transparent">
                    Create New Manager
                  </DialogTitle>
                  <DialogDescription>
                    Add a new management user to the system
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  {/* Auto-generated fields - Display only */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="managementid">Manager ID</Label>
                      <Input
                        id="managementid"
                        value={nextId}
                        disabled
                        className="bg-gray-100"
                      />
                    </div>
                    <div>
                      <Label htmlFor="username">Username</Label>
                      <Input
                        id="username"
                        value={nextUsername}
                        disabled
                        className="bg-gray-100"
                      />
                    </div>
                  </div>

                  {/* Personal Information */}
                  <div className="space-y-3">
                    <h4 className="font-medium text-gray-900">
                      Personal Information
                    </h4>
                    <div>
                      <Label htmlFor="name">Full Name</Label>
                      <Input
                        id="name"
                        value={newManager.name}
                        onChange={(e) =>
                          setNewManager({ ...newManager, name: e.target.value })
                        }
                        placeholder="Enter full name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">Email Address</Label>
                      <Input
                        id="email"
                        type="email"
                        value={newManager.email}
                        onChange={(e) =>
                          setNewManager({
                            ...newManager,
                            email: e.target.value,
                          })
                        }
                        placeholder="Enter email address"
                      />
                    </div>
                    <div>
                      <Label htmlFor="phoneno">Phone Number</Label>
                      <Input
                        id="phoneno"
                        value={newManager.phoneno}
                        onChange={(e) =>
                          setNewManager({
                            ...newManager,
                            phoneno: e.target.value,
                          })
                        }
                        placeholder="Enter 10-digit phone number"
                        maxLength={10}
                      />
                    </div>
                  </div>

                  {/* Credentials */}
                  <div className="space-y-3">
                    <h4 className="font-medium text-gray-900">Credentials</h4>
                    <div>
                      <Label htmlFor="password">Password</Label>
                      <div className="relative">
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          value={newManager.password}
                          onChange={(e) =>
                            setNewManager({
                              ...newManager,
                              password: e.target.value,
                            })
                          }
                          placeholder="Enter password (min 6 characters)"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="confirmPassword">Confirm Password</Label>
                      <div className="relative">
                        <Input
                          id="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          value={newManager.confirmPassword}
                          onChange={(e) =>
                            setNewManager({
                              ...newManager,
                              confirmPassword: e.target.value,
                            })
                          }
                          placeholder="Confirm password"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() =>
                            setShowConfirmPassword(!showConfirmPassword)
                          }
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>

                  <Button
                    onClick={handleAddManager}
                    className="w-full bg-purple-600 hover:bg-purple-700"
                  >
                    Create Manager
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        <div className="hidden sm:flex flex-row items-center gap-2">
          <Button
            onClick={fetchManagers}
            variant="outline"
            className="flex items-center gap-2 text-black"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
            <DialogTrigger asChild>
              <Button
                onClick={openAddModal}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Add Manager
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-purple-700 bg-clip-text text-transparent">
                  Create New Manager
                </DialogTitle>
                <DialogDescription>
                  Add a new management user to the system
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                {/* Auto-generated fields - Display only */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="managementid">Manager ID</Label>
                    <Input
                      id="managementid"
                      value={nextId}
                      disabled
                      className="bg-gray-100"
                    />
                  </div>
                  <div>
                    <Label htmlFor="username">Username</Label>
                    <Input
                      id="username"
                      value={nextUsername}
                      disabled
                      className="bg-gray-100"
                    />
                  </div>
                </div>

                {/* Personal Information */}
                <div className="space-y-3">
                  <h4 className="font-medium text-gray-900">
                    Personal Information
                  </h4>
                  <div>
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      value={newManager.name}
                      onChange={(e) =>
                        setNewManager({ ...newManager, name: e.target.value })
                      }
                      placeholder="Enter full name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={newManager.email}
                      onChange={(e) =>
                        setNewManager({ ...newManager, email: e.target.value })
                      }
                      placeholder="Enter email address"
                    />
                  </div>
                  <div>
                    <Label htmlFor="phoneno">Phone Number</Label>
                    <Input
                      id="phoneno"
                      value={newManager.phoneno}
                      onChange={(e) =>
                        setNewManager({
                          ...newManager,
                          phoneno: e.target.value,
                        })
                      }
                      placeholder="Enter 10-digit phone number"
                      maxLength={10}
                    />
                  </div>
                </div>

                {/* Credentials */}
                <div className="space-y-3">
                  <h4 className="font-medium text-gray-900">Credentials</h4>
                  <div>
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        value={newManager.password}
                        onChange={(e) =>
                          setNewManager({
                            ...newManager,
                            password: e.target.value,
                          })
                        }
                        placeholder="Enter password (min 6 characters)"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="confirmPassword">Confirm Password</Label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        value={newManager.confirmPassword}
                        onChange={(e) =>
                          setNewManager({
                            ...newManager,
                            confirmPassword: e.target.value,
                          })
                        }
                        placeholder="Confirm password"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={handleAddManager}
                  className="w-full bg-purple-600 hover:bg-purple-700"
                >
                  Create Manager
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-3">
        <Card
          className="bg-gradient-to-r from-purple-600 to-purple-700 border-0"
          style={{
            maxHeight: "80px",
            minHeight: "65px",
            overflow: "hidden",
            paddingTop: "13px",
          }}
        >
          <CardContent className="h-full">
            <div className="flex items-center justify-between h-full">
              <div>
                <p className="text-purple-100 text-xs font-medium mb-0.5">
                  Total Managers
                </p>
                <p className="text-2xl font-bold text-white leading-tight">
                  {managers.length}
                </p>
              </div>
              <Users className="h-6 w-6 text-purple-200" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Managers Table */}
      <Card
        style={{ maxHeight: "390px", minHeight: "200px", overflow: "hidden" }}
      >
        <CardHeader>
          <CardTitle className="text-xl font-bold text-gray-900">
            Management Users
          </CardTitle>
          <CardDescription>
            List of all management users in the system
          </CardDescription>
        </CardHeader>
        <CardContent
          className="p-2 md:p-3 lg:p-4 xl:p-4 h-full"
          style={{ maxHeight: "320px", overflowY: "auto" }}
        >
          <div className="max-h-96 overflow-y-auto pr-2">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Manager ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Username</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {managers.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="text-center text-gray-500"
                    >
                      No managers found
                    </TableCell>
                  </TableRow>
                ) : (
                  managers.map((manager) => (
                    <TableRow key={manager.managementid}>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className="bg-purple-100 text-purple-800"
                        >
                          {manager.managementid}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">
                        {manager.name}
                      </TableCell>
                      <TableCell>{manager.email}</TableCell>
                      <TableCell>{manager.phoneno}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{manager.username}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditModal(manager)}
                            className="text-blue-600 border-blue-600 hover:bg-blue-50"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openResetPasswordModal(manager)}
                            className="text-orange-600 border-orange-600 hover:bg-orange-50"
                          >
                            <KeyRound className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-red-600 border-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  Delete Manager
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete {manager.name}
                                  ? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeleteManager(manager)}
                                  className="bg-red-600 hover:bg-red-700"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Edit Manager Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-purple-700 bg-clip-text text-transparent">
              Edit Manager
            </DialogTitle>
            <DialogDescription>Update manager information</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-name">Full Name</Label>
              <Input
                id="edit-name"
                value={editManager.name}
                onChange={(e) =>
                  setEditManager({ ...editManager, name: e.target.value })
                }
                placeholder="Enter full name"
              />
            </div>
            <div>
              <Label htmlFor="edit-email">Email Address</Label>
              <Input
                id="edit-email"
                type="email"
                value={editManager.email}
                onChange={(e) =>
                  setEditManager({ ...editManager, email: e.target.value })
                }
                placeholder="Enter email address"
              />
            </div>
            <div>
              <Label htmlFor="edit-phoneno">Phone Number</Label>
              <Input
                id="edit-phoneno"
                value={editManager.phoneno}
                onChange={(e) =>
                  setEditManager({ ...editManager, phoneno: e.target.value })
                }
                placeholder="Enter 10-digit phone number"
                maxLength={10}
              />
            </div>
            <Button
              onClick={handleEditManager}
              className="w-full bg-purple-600 hover:bg-purple-700"
            >
              Update Manager
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reset Password Modal */}
      <Dialog
        open={isResetPasswordModalOpen}
        onOpenChange={setIsResetPasswordModalOpen}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-purple-700 bg-clip-text text-transparent">
              Reset Password
            </DialogTitle>
            <DialogDescription>
              Reset password for {selectedManager?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="new-password">New Password</Label>
              <div className="relative">
                <Input
                  id="new-password"
                  type={showNewPassword ? "text" : "password"}
                  value={resetPassword.newPassword}
                  onChange={(e) =>
                    setResetPassword({
                      ...resetPassword,
                      newPassword: e.target.value,
                    })
                  }
                  placeholder="Enter new password (min 6 characters)"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                >
                  {showNewPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            <div>
              <Label htmlFor="confirm-new-password">Confirm New Password</Label>
              <div className="relative">
                <Input
                  id="confirm-new-password"
                  type={showConfirmNewPassword ? "text" : "password"}
                  value={resetPassword.confirmPassword}
                  onChange={(e) =>
                    setResetPassword({
                      ...resetPassword,
                      confirmPassword: e.target.value,
                    })
                  }
                  placeholder="Confirm new password"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() =>
                    setShowConfirmNewPassword(!showConfirmNewPassword)
                  }
                >
                  {showConfirmNewPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            <Button
              onClick={handleResetPassword}
              className="w-full bg-purple-600 hover:bg-purple-700"
            >
              Reset Password
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
