import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
    LayoutDashboard, Users, Building2, Tags,
    ClipboardList, FileBarChart, Settings,
    ChevronLeft, ChevronRight, LogOut, ShieldCheck,
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";

const navItems = [
    { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/admin/users", label: "Users", icon: Users },
    { to: "/admin/committees", label: "Committees", icon: Building2 },
    { to: "/admin/categories", label: "Categories", icon: Tags },
    { to: "/admin/complaints", label: "Complaints", icon: ClipboardList },
    { to: "/admin/reports", label: "Reports", icon: FileBarChart },
    { to: "/admin/settings", label: "Settings", icon: Settings },
];

export default function Sidebar() {
    const [collapsed, setCollapsed] = useState(false);
    const navigate = useNavigate();

    const handleLogout = async () => {
        await supabase.auth.signOut();
        navigate("/");
    };

    return (
        <aside
            className={`h-screen sticky top-0 bg-brand-navy text-white flex flex-col transition-all duration-300 ${collapsed ? "w-20" : "w-64"
                }`}
        >
            <div className="flex items-center justify-between px-4 py-5">
                {!collapsed && (
                    <span className="font-bold text-sm tracking-wide whitespace-nowrap overflow-hidden">
                        CampusResolve
                    </span>
                )}
                <button
                    onClick={() => setCollapsed((c) => !c)}
                    className="p-1.5 rounded-md hover:bg-white/10 transition-colors ml-auto"
                >
                    {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                </button>
            </div>

            <nav className="flex-1 px-3 space-y-1">
                {navItems.map(({ to, label, icon: Icon }) => (
                    <NavLink
                        key={to}
                        to={to}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive ? "bg-brand-blue text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
                            }`
                        }
                    >
                        <Icon className="w-5 h-5 shrink-0" />
                        {!collapsed && <span className="whitespace-nowrap">{label}</span>}
                    </NavLink>
                ))}
            </nav>

            <div className="border-t border-white/10 px-3 py-4 space-y-3">
                <div className="flex items-center gap-3 px-3">
                    <span className="w-9 h-9 rounded-full bg-red-500/20 flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-5 h-5 text-red-400" />
                    </span>
                    {!collapsed && (
                        <div className="overflow-hidden">
                            <p className="text-sm font-semibold whitespace-nowrap">ADMIN</p>
                            <p className="text-xs text-white/50 whitespace-nowrap">admin@campus.edu</p>
                        </div>
                    )}
                </div>

                <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium w-full text-white/70 hover:bg-red-500/20 hover:text-red-300 transition-colors"
                >
                    <LogOut className="w-5 h-5 shrink-0" />
                    {!collapsed && <span className="whitespace-nowrap">Logout</span>}
                </button>
            </div>
        </aside>
    );
}