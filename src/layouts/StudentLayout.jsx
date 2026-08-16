import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { LayoutDashboard, FileText, ListChecks, Bell, Star, User, LogOut, Menu } from "lucide-react";
import { supabase } from "../lib/supabaseClient.js";

const navItems = [
    { to: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/student/raise-complaint", label: "Raise Complaint", icon: FileText },
    { to: "/student/my-complaints", label: "My Complaints", icon: ListChecks },
    { to: "/student/notifications", label: "Notifications", icon: Bell },
    { to: "/student/feedback", label: "Feedback", icon: Star },
    { to: "/student/profile", label: "Profile", icon: User },
];

export default function StudentLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(true);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        window.location.href = "/select-role";
    };

    return (
        <div className="min-h-screen flex bg-gray-50 relative">
            <aside
                className={`bg-[#0f1f3d] text-white flex flex-col py-5 px-3 transition-all duration-300 ease-in-out overflow-hidden shrink-0 ${sidebarOpen ? "w-56" : "w-0 px-0"
                    }`}
            >
                <div className="flex items-center pl-9 pr-2 mb-6 whitespace-nowrap h-8">
                    <span className="font-bold text-white tracking-tight text-base">
                        CampusResolve
                    </span>
                </div>

                <nav className="flex-1 space-y-1 whitespace-nowrap">
                    {navItems.map(({ to, label, icon: Icon }) => (
                        <NavLink
                            key={to}
                            to={to}
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive ? "bg-blue-600 text-white" : "text-gray-300 hover:bg-white/10"
                                }`
                            }
                        >
                            <Icon size={17} className="shrink-0" />
                            {label}
                        </NavLink>
                    ))}
                </nav>
                <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-300 hover:bg-white/10 whitespace-nowrap"
                >
                    <LogOut size={17} className="shrink-0" />
                    Logout
                </button>
            </aside>

            {/* Fixed hamburger — stays in the exact same spot always, never moves */}
            <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className={`absolute top-5 left-3 z-10 p-1.5 rounded-md transition-colors ${sidebarOpen ? "text-gray-300 hover:bg-white/10" : "text-gray-500 hover:bg-gray-200"
                    }`}
            >
                <Menu size={20} />
            </button>

            <main className="flex-1 min-w-0 p-8">
                <Outlet />
            </main>
        </div>
    );
}