"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  FileText,
  Bell,
  Home,
  Settings,
  LogOut,
  X,
  Calendar,
  CreditCard,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function MobileSidebar({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const prevPathname = useRef(pathname);

  // Close sidebar when path changes (but not on initial open)
  useEffect(() => {
    if (isOpen && prevPathname.current !== pathname) {
      onClose();
    }
    prevPathname.current = pathname;
  }, [pathname, isOpen, onClose]);

  // Prevent scrolling when sidebar is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isOpen]);

  const navigationItems = [
    { name: "Dashboard", href: "/dashboard", icon: Home },
    { name: "Attendance", href: "/attendance", icon: Calendar },
    { name: "Exam Results", href: "/exam-results", icon: FileText },
    { name: "Notifications", href: "/notifications", icon: Bell },
    { name: "Fee Payments", href: "/fee", icon: CreditCard },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 md:hidden">
      <div className="fixed inset-y-0 left-0 w-64 bg-[#1a2530] shadow-lg transform transition-transform duration-300 ease-in-out">
        <div className="flex justify-end p-4">
          <Button
            variant="ghost"
            size="icon"
            className="text-white"
            onClick={onClose}
          >
            <X className="h-6 w-6" />
          </Button>
        </div>
        <div className="flex-1 py-2">
          <nav className="px-2 space-y-1">
            {navigationItems.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  className={cn(
                    "flex items-center px-4 py-3 text-sm font-medium rounded-md",
                    pathname === link.href
                      ? "bg-[#0199FF] text-white"
                      : "text-gray-300 hover:bg-[#0199FF]/10 hover:text-white"
                  )}
                  onClick={onClose}
                >
                  <Icon className="mr-3 h-5 w-5" />
                  {link.name}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="p-4 border-t border-[#0199FF]/30">
          <button
            className="flex items-center px-4 py-2 text-sm font-medium text-gray-300 rounded-md hover:bg-[#0199FF]/10 hover:text-white w-full"
            onClick={() => {
              try {
                localStorage.removeItem("parentToken");
                localStorage.removeItem("parentUser");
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
      </div>
    </div>
  );
}
