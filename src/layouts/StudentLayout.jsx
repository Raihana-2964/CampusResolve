import { NavLink, Outlet } from "react-router-dom";
import { LayoutDashboard, FileText, ListChecks, Bell, User, LogOut } from "lucide-react";
import { supabase } from "../lib/supabaseClient.js";

const navItems = [
    { to: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/student/raise-complaint", label: "Raise Complaint", icon: FileText },
    { to: "/student/my-complaints", label: "My Complaints", icon: ListChecks },
    { to: "/student/notifications", label: "Notifications", icon: Bell },
    { to: "/student/profile", label: "Profile", icon: User },
];

export default function StudentLayout() {
    const handleLogout = async () => {
        await supabase.auth.signOut();
        window.location.href = "/select-role";
    };

    return (
        <div className="min-h-screen flex bg-gray-50">
            <aside className="w-56 bg-[#0f1f3d] text-white flex flex-col py-6 px-3">
                <nav className="flex-1 space-y-1">
                    {navItems.map(({ to, label, icon: Icon }) => (
                        <NavLink
                            key={to}
                            to={to}
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive ? "bg-blue-600 text-white" : "text-gray-300 hover:bg-white/10"
                                }`
                            }
                        >
                            <Icon size={17} />
                            {label}
                        </NavLink>
                    ))}
                </nav>
                <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-300 hover:bg-white/10"
                >
                    <LogOut size={17} />
                    Logout
                </button>
            </aside>
            <main className="flex-1 p-8">
                <Outlet />
            </main>
        </div>
    );
}