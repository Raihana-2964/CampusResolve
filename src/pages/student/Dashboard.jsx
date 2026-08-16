import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { supabase } from "../../lib/supabaseClient.js";

const STAT_CONFIG = [
    { key: "total", label: "My Complaints", color: "text-blue-600", bg: "bg-blue-50" },
    { key: "in_progress", label: "In Progress", color: "text-orange-600", bg: "bg-orange-50" },
    { key: "resolved", label: "Resolved", color: "text-green-600", bg: "bg-green-50" },
    { key: "closed", label: "Closed", color: "text-gray-600", bg: "bg-gray-100" },
];

const CHART_COLORS = {
    open: "#3b82f6",
    in_progress: "#f97316",
    resolved: "#22c55e",
    rejected: "#ef4444",
    closed: "#9ca3af",
};

const CHART_LABELS = {
    open: "Open",
    in_progress: "In Progress",
    resolved: "Resolved",
    rejected: "Rejected",
    closed: "Closed",
};

export default function Dashboard() {
    const [student, setStudent] = useState(null);
    const [counts, setCounts] = useState({ total: 0, in_progress: 0, resolved: 0, closed: 0 });
    const [chartData, setChartData] = useState([]);
    const [recent, setRecent] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const load = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                navigate("/login/student");
                return;
            }

            const { data: studentData, error: studentError } = await supabase
                .from("students")
                .select("*")
                .eq("id", user.id)
                .single();

            if (studentError) {
                console.error(studentError);
            } else {
                setStudent(studentData);
            }

            const { data: complaints, error: complaintsError } = await supabase
                .from("complaints")
                .select("id, complaint_code, title, status, created_at")
                .eq("student_id", user.id)
                .order("created_at", { ascending: false });

            if (!complaintsError && complaints) {
                setCounts({
                    total: complaints.length,
                    in_progress: complaints.filter((c) => c.status === "in_progress").length,
                    resolved: complaints.filter((c) => c.status === "resolved").length,
                    closed: complaints.filter((c) => c.status === "closed").length,
                });

                const statusCounts = complaints.reduce((acc, c) => {
                    const status = c.status || "open";
                    acc[status] = (acc[status] || 0) + 1;
                    return acc;
                }, {});

                setChartData(
                    Object.entries(statusCounts).map(([status, value]) => ({
                        name: CHART_LABELS[status] || status,
                        value,
                        color: CHART_COLORS[status] || "#9ca3af",
                    }))
                );

                setRecent(complaints.slice(0, 5));
            }

            setLoading(false);
        };
        load();
    }, [navigate]);

    if (loading) return <p className="text-center text-gray-500">Loading...</p>;

    const firstName = student?.name?.split(" ")[0] || "there";
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

    return (
        <div>
            <div className="bg-gradient-to-r from-brand-navy to-[#1e3a6d] rounded-2xl px-6 py-6 mb-8 shadow-sm">
                <p className="text-blue-200 text-sm font-medium">{greeting} 👋</p>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
                    Welcome back, {firstName}
                </h1>
                <p className="text-blue-200/80 text-sm mt-1">
                    Here's what's happening with your complaints today.
                </p>
            </div>

            <div className="grid grid-cols-4 gap-4 mb-8">
                {STAT_CONFIG.map((s) => (
                    <div key={s.key} className={`${s.bg} rounded-xl p-5 text-center`}>
                        <div className={`text-xs font-semibold ${s.color} mb-2`}>{s.label}</div>
                        <div className={`text-3xl font-bold ${s.color}`}>{counts[s.key]}</div>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
                {/* ---- Visual progress chart ---- */}
                <div className="bg-white border border-gray-200 rounded-xl p-6">
                    <h2 className="text-base font-semibold text-[#0f1f3d] mb-4">Status Breakdown</h2>
                    {chartData.length === 0 ? (
                        <div className="flex items-center justify-center h-48 text-sm text-gray-400">
                            No data to display yet.
                        </div>
                    ) : (
                        <div className="h-56">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={chartData}
                                        dataKey="value"
                                        nameKey="name"
                                        innerRadius={55}
                                        outerRadius={80}
                                        paddingAngle={3}
                                    >
                                        {chartData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                    <Legend
                                        verticalAlign="bottom"
                                        height={36}
                                        iconType="circle"
                                        iconSize={8}
                                        wrapperStyle={{ fontSize: "12px" }}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>

                {/* ---- Recent Complaints ---- */}
                <div className="bg-white border border-gray-200 rounded-xl p-6">
                    <h2 className="text-base font-semibold text-[#0f1f3d] mb-4">Recent Complaints</h2>
                    {recent.length === 0 ? (
                        <div className="text-center py-6">
                            <p className="text-gray-400 mb-4">No complaints raised yet.</p>
                            <button
                                onClick={() => navigate("/student/raise-complaint")}
                                className="bg-green-600 hover:bg-green-700 text-white text-sm font-semibold px-5 py-2.5 rounded-lg"
                            >
                                Raise New Complaint
                            </button>
                        </div>
                    ) : (
                        <ul className="divide-y divide-gray-100">
                            {recent.map((c) => (
                                <li key={c.id} className="py-3 flex justify-between text-sm">
                                    <span className="font-medium text-gray-800">{c.title}</span>
                                    <span className="text-gray-400">{c.complaint_code} · {c.status}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
}