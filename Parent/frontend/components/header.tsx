"use client";

import Link from "next/link";
import { Bell, Menu, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import MobileSidebar from "./mobile-sidebar";
import { notificationsData } from "@/lib/mock-data";
import { useRouter } from "next/navigation";

export default function Header({ onMenuClick }: { onMenuClick?: () => void }) {
  const router = useRouter();

  // Count unread notifications
  const unreadCount = notificationsData.filter((n) => n.isNew).length;

  const handleLogout = () => {
    try {
      localStorage.removeItem("parentToken");
      localStorage.removeItem("parentUser");
      router.push("/login");
    } catch (error) {
      console.error("Error during logout:", error);
      router.push("/login");
    }
  };

  return (
    <>
      <header className="bg-black border-b border-[#0199FF]/30 py-2">
        <div className="max-w-screen-xl mx-auto px-4 flex flex-wrap items-center justify-between">
          <div className="flex items-center min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden mr-2 text-white"
              onClick={onMenuClick}
            >
              <Menu className="h-6 w-6" />
            </Button>

            <Link href="/dashboard" className="flex items-center min-w-0">
              <div className="w-8 h-8 rounded-full bg-teal-500 flex items-center justify-center mr-2 shrink-0">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-5 h-5"
                >
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c0 2 1 3 3 3h6c2 0 3-1 3-3v-5" />
                </svg>
              </div>
              <span className="font-bold text-sm sm:text-base md:text-lg text-white truncate max-w-[140px] xs:max-w-[180px] sm:max-w-none">
                BORCELLE PUBLIC SCHOOL
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2 xs:gap-3 sm:gap-4 mt-2 md:mt-0 ml-auto">
            <Link href="/notifications">
              <Button
                variant="ghost"
                size="icon"
                className="relative text-white"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 rounded-full flex items-center justify-center text-xs text-white">
                  {unreadCount}
                </span>
              </Button>
            </Link>
            {/* Logout button hidden */}
            <Button
              variant="ghost"
              size="icon"
              className="text-white hidden"
              onClick={handleLogout}
            >
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>
    </>
  );
}
