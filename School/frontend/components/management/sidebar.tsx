"use client";

import { useRouter, usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Bell,
  UserCheck,
  AlertCircle,
  Users,
  User,
  CreditCard,
  Calendar,
  Settings,
  LogOut,
  BookOpenCheck,
} from "lucide-react";
import AuthService from "@/lib/api/auth-service";
import { useToast } from "@/components/ui/use-toast";

interface ManagementSidebarProps {
  setMobileMenuOpen?: (open: boolean) => void;
}

export function ManagementSidebar({
  setMobileMenuOpen,
}: ManagementSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();

  const menuItems = [
    {
      title: "Dash Board",
      icon: "dashboard",
      href: "/management/dashboard",
    },
    {
      title: "Add Notifications",
      icon: "bell",
      href: "/management/notifications",
    },
    {
      title: "Staff Attendance",
      icon: "user-check",
      href: "/management/staff-attendance",
    },
    {
      title: "Fee Management",
      icon: "alert-circle",
      href: "/management/fee-alerts",
    },
    {
      title: "Students",
      icon: "users",
      href: "/management/students",
    },
    {
      title: "Teachers",
      icon: "user",
      href: "/management/teachers",
    },
    {
      title: "Class Management",
      icon: "book-open-check",
      href: "/management/class-management",
    },
    {
      title: "Expenditures",
      icon: "credit-card",
      href: "/management/expenditures",
      disabled: false,
    },
    {
      title: "Calendar",
      icon: "calendar",
      href: "/management/calendar",
    },
    {
      title: "Settings",
      icon: "settings",
      href: "/management/settings",
    },
  ];

  const handleNavigation = (href: string, disabled?: boolean) => {
    if (disabled) return;
    if (setMobileMenuOpen) {
      setMobileMenuOpen(false);
    }
    router.push(href);
  };

  const handleSignOut = async () => {
    try {
      await AuthService.logout();
      toast({
        title: "Success",
        description: "Signed out successfully",
      });
      router.push("/");
    } catch (error) {
      console.error("Error signing out:", error);
      toast({
        title: "Error",
        description: "Failed to sign out",
        variant: "destructive",
      });
    }
  };

  const getIcon = (name: string) => {
    switch (name) {
      case "dashboard":
        return <LayoutDashboard className="w-5 h-5" />;
      case "bell":
        return <Bell className="w-5 h-5" />;
      case "user-check":
        return <UserCheck className="w-5 h-5" />;
      case "alert-circle":
        return <AlertCircle className="w-5 h-5" />;
      case "users":
        return <Users className="w-5 h-5" />;
      case "user":
        return <User className="w-5 h-5" />;
      case "book-open-check":
        return <BookOpenCheck className="w-5 h-5" />;
      case "credit-card":
        return <CreditCard className="w-5 h-5" />;
      case "calendar":
        return <Calendar className="w-5 h-5" />;
      case "settings":
        return <Settings className="w-5 h-5" />;
      default:
        return <div className="w-5 h-5"></div>;
    }
  };

  return (
    <div className="fixed top-0 left-0 h-screen w-64 bg-teal-600 text-white z-50 flex flex-col">
      {/* Header Section - Fixed height */}
      <div className="flex items-center gap-2 p-4 bg-teal-600 text-white border-b border-teal-500 flex-shrink-0">
        <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-white flex items-center justify-center text-teal-600 text-xs font-bold">
          BPS
        </div>
        <h1 className="font-bold text-xs lg:text-sm">BORCELLE PUBLIC SCHOOL</h1>
      </div>

      {/* Scrollable Menu Section */}
      <div className="flex-1 py-4 px-2 overflow-y-auto overflow-x-hidden">
        <style jsx>{`
          .custom-scrollbar::-webkit-scrollbar {
            width: 4px;
          }
          .custom-scrollbar::-webkit-scrollbar-track {
            background: rgba(255, 255, 255, 0.1);
            border-radius: 4px;
          }
          .custom-scrollbar::-webkit-scrollbar-thumb {
            background: rgba(255, 255, 255, 0.3);
            border-radius: 4px;
          }
          .custom-scrollbar::-webkit-scrollbar-thumb:hover {
            background: rgba(255, 255, 255, 0.5);
          }
        `}</style>

        <div className="custom-scrollbar h-full">
          <ul className="space-y-2">
            {menuItems.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/management/dashboard" &&
                  pathname.startsWith(item.href));

              return (
                <li key={item.title}>
                  <button
                    onClick={() => handleNavigation(item.href, item.disabled)}
                    className={cn(
                      "flex items-center gap-3 p-2 rounded-md w-full text-left transition-colors duration-200",
                      item.disabled
                        ? "text-gray-400 cursor-not-allowed opacity-70"
                        : isActive
                        ? "bg-white text-teal-600 font-bold shadow-md"
                        : "text-white hover:bg-teal-700"
                    )}
                    disabled={item.disabled}
                  >
                    {getIcon(item.icon)}
                    <span className="text-sm">{item.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Footer Section - Fixed at bottom */}
      <div className="p-4 border-t border-teal-500 flex-shrink-0">
        <button
          onClick={handleSignOut}
          className="flex items-center gap-3 p-2 rounded-md w-full text-left text-white hover:bg-teal-700 transition-colors duration-200"
        >
          <LogOut className="w-5 h-5" />
          <span className="text-sm">Sign Out</span>
        </button>
      </div>
    </div>
  );
}
