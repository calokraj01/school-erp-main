"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { ManagementSidebar } from "@/components/management/sidebar";
import AuthService from "@/lib/api/auth-service";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ManagementLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      setLoading(true);
      const user = AuthService.getCurrentUser();

      if (!user) {
        toast.error("Please log in to access this page");
        router.push("/");
        return;
      }

      if (user.role !== "management") {
        toast.error("You don't have permission to access this page");
        router.push("/");
        return;
      }

      setLoading(false);
    };

    checkAuth();
  }, [router, pathname]);

  // Close sidebar when route changes on mobile
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gray-900">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Mobile Hamburger Button - Fixed Position */}
      <div className="lg:hidden fixed top-4 left-4 z-[60]">
        <Button
          variant="outline"
          size="icon"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="bg-white/10 border-white/20 text-white hover:bg-white/20"
        >
          {sidebarOpen ? (
            <X className="h-4 w-4" />
          ) : (
            <Menu className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Desktop Sidebar - Always visible on large screens */}
      <div className="hidden lg:block">
        <ManagementSidebar />
      </div>

      {/* Mobile Sidebar - Slides in from left */}
      <div
        className={`
          lg:hidden fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-in-out
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <ManagementSidebar setMobileMenuOpen={setSidebarOpen} />
      </div>

      {/* Main Content Area */}
      <div className="lg:pl-64">
        <main className="min-h-screen bg-gray-900">
          {/* Add padding top on mobile to account for hamburger button */}
          <div className="lg:pt-0 pt-16">{children}</div>
        </main>
      </div>

      <Toaster />
    </div>
  );
}
