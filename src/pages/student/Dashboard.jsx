import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient.js";

const STAT_CONFIG = [
    { key: "total", label: "My Complaints", color: "text-blue-600", bg: "bg-blue-50" },
    { key: "in_progress", label: "In Progress", color: "text-orange-600", bg: "bg-orange-50" },
    { key: "resolved", label: "Resolved", color: "text-green-600", bg: "bg-green-50" },
    { key: "closed", label: "Closed", color: "text-gray-600", bg: "bg-gray-100" },
];

export default function Dashboard() {
    const [student, setStudent] = useState(null);
    const [counts, setCounts] = useState({ total: 0, in_progress: 0, resolved: 0, closed: 0 });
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
                setRecent(complaints.slice(0, 5));
            }

            setLoading(false);
        };
        load();
    }, [navigate]);

    if (loading) return <p className="text-center text-gray-500">Loading...</p>;

    return (
        <div>
            <h1 className="text-2xl font-bold text-[#0f1f3d] mb-1">Dashboard</h1>
            <p className="text-sm text-gray-400 mb-6">
                Welcome, {student?.name || "Student"} · {student?.usn}
            </p>

            <div className="grid grid-cols-4 gap-4 mb-8">
                {STAT_CONFIG.map((s) => (
                    <div key={s.key} className={`${s.bg} rounded-xl p-5 text-center`}>
                        <div className={`text-xs font-semibold ${s.color} mb-2`}>{s.label}</div>
                        <div className={`text-3xl font-bold ${s.color}`}>{counts[s.key]}</div>
                    </div>
                ))}
            </div>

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
    );
}