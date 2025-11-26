"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  FileText,
  Bell,
  Home,
  Settings,
  LogOut,
  Calendar,
  CreditCard,
  Users,
  AlertCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import StudentService from "@/lib/api/student-service";

export default function Sidebar({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  const [hasFeealert, setHasFeealert] = useState(false);

  useEffect(() => {
    const checkFeealert = async () => {
      try {
        const selectedStudent = StudentService.getSelectedStudent();
        if (selectedStudent && selectedStudent.feealert === true) {
          setHasFeealert(true);
        } else {
          setHasFeealert(false);
        }
      } catch (error) {
        console.error("Error checking fee alert:", error);
        setHasFeealert(false);
      }
    };

    checkFeealert();
    // Check periodically in case student changes
    const interval = setInterval(checkFeealert, 5000);
    return () => clearInterval(interval);
  }, []);

  const navigationItems = [
    { name: "Dashboard", href: "/dashboard", icon: Home },
    { name: "Attendance", href: "/attendance", icon: Calendar },
    { name: "Exam Results", href: "/exam-results", icon: FileText },
    { name: "Notifications", href: "/notifications", icon: Bell },
    { name: "Fee Info", href: "/fee", icon: CreditCard, hasAlert: hasFeealert },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  return (
    <aside
      className={cn(
        "hidden md:flex flex-col w-64 bg-[#1a2530] border-r border-[#0199FF]/30",
        className
      )}
    >
      <div className="flex-1 py-6">
        <nav className="px-2 space-y-1">
          {navigationItems.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.name}
                href={link.href}
                className={cn(
                  "flex items-center px-4 py-3 text-sm font-medium rounded-md relative",
                  pathname === link.href
                    ? "bg-[#0199FF] text-white"
                    : "text-gray-300 hover:bg-[#0199FF]/10 hover:text-white"
                )}
              >
                <Icon className="mr-3 h-5 w-5" />
                {link.name}
                {link.hasAlert && (
                  <div className="flex items-center ml-2">
                    <AlertCircle className="h-4 w-4 text-red-500 mr-1" />
                    <span className="text-xs font-medium text-red-500 animate-pulse">
                      Important!
                    </span>
                  </div>
                )}
              </Link>
            );
          })}
          <Link
            href="/ward-selection"
            className={cn(
              "flex items-center px-4 py-3 text-sm font-medium rounded-md",
              pathname === "/ward-selection"
                ? "bg-[#0199FF] text-white"
                : "text-gray-300 hover:bg-[#0199FF]/10 hover:text-white"
            )}
          >
            <Users className="mr-3 h-5 w-5" />
            Reselect Ward
          </Link>
        </nav>
      </div>
      <div className="p-4 border-t border-[#0199FF]/30">
        <button
          className="flex items-center px-4 py-2 text-sm font-medium text-gray-300 rounded-md hover:bg-[#0199FF]/10 hover:text-white w-full"
          onClick={() => {
            try {
              localStorage.removeItem("parentToken");
              localStorage.removeItem("parentUser");
              localStorage.removeItem("selectedStudent");
              window.location.href = "/login";
            } catch (error) {
              console.error("Error during logout:", error);
              window.location.href = "/login";
            }
          }}
        >
          <LogOut className="mr-3 h-5 w-5" />
          Logout
        </button>
      </div>
    </aside>
  );
}
