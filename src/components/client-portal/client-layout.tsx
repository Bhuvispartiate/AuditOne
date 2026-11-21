import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  CheckSquare,
  Receipt,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { pmsStore } from "@/lib/data/store";
import { toast } from "sonner";

interface ClientLayoutProps {
  children: React.ReactNode;
}

export function ClientLayout({ children }: ClientLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentUser = pmsStore.getCurrentUser();
  const clientId = currentUser?.client_id;
  const client = clientId ? pmsStore.getClientById(clientId) : null;

  const navItems = [
    { title: "Dashboard", href: "/client/dashboard", icon: LayoutDashboard },
    { title: "Client Details", href: "/client/details", icon: Building2 },
    { title: "Tasks", href: "/client/tasks", icon: CheckSquare },
    { title: "Invoices", href: "/client/invoices", icon: Receipt },
  ];

  const handleLogout = () => {
    pmsStore.signOut();
    toast.info("You have been signed out from the Client Portal.");
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row text-slate-900 font-sans antialiased">
      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between bg-[#19196F] text-white px-4 py-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-xl bg-white/10 flex items-center justify-center font-extrabold text-white text-sm">
            {client?.client_code?.slice(0, 2) || "CP"}
          </div>
          <div>
            <h1 className="text-xs font-extrabold truncate max-w-[180px]">
              {client?.client_name || "Client Portal"}
            </h1>
            <span className="text-[10px] text-blue-200 block">PMS Client Portal</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 rounded-lg text-white hover:bg-white/10"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Sidebar (Desktop & Mobile Drawer) */}
      <aside
        className={`${
          mobileMenuOpen ? "block" : "hidden"
        } md:block md:w-64 bg-[#19196F] text-white shrink-0 flex flex-col justify-between z-40 fixed md:sticky top-0 h-screen`}
      >
        <div className="p-5 space-y-6">
          {/* Client Identity Header */}
          <div className="flex items-center gap-3 border-b border-white/10 pb-5">
            <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center font-extrabold text-white text-base shadow-sm">
              {client?.client_name?.slice(0, 1) || "C"}
            </div>
            <div className="overflow-hidden">
              <h2 className="text-sm font-extrabold text-white truncate">
                {client?.client_name || "Client Portal"}
              </h2>
              <span className="text-[10px] text-blue-200 block font-mono truncate">
                {client?.client_code || "PORTAL"}
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                location.pathname === item.href ||
                (item.href !== "/client/dashboard" && location.pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? "bg-white text-[#19196F] shadow-sm"
                      : "text-slate-300 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? "text-[#19196F]" : "text-blue-300"}`} />
                  <span>{item.title}</span>
                  {isActive && <ChevronRight className="h-3.5 w-3.5 ml-auto text-[#19196F]" />}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer Account Card & Logout */}
        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="bg-white/5 rounded-2xl p-3 border border-white/10 flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-blue-500/20 text-blue-300 flex items-center justify-center font-bold text-xs">
              {currentUser?.full_name?.slice(0, 1) || "U"}
            </div>
            <div className="overflow-hidden flex-1">
              <span className="text-xs font-extrabold text-white block truncate">
                {currentUser?.full_name || "Authorized User"}
              </span>
              <span className="text-[10px] text-slate-300 block truncate">
                {currentUser?.email}
              </span>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            onClick={handleLogout}
            className="w-full text-xs font-bold text-rose-300 hover:text-rose-100 hover:bg-rose-500/20 rounded-xl justify-start gap-2 h-9"
          >
            <LogOut className="h-3.5 w-3.5 text-rose-300" />
            <span>Sign Out</span>
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 md:p-8 max-w-7xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}
