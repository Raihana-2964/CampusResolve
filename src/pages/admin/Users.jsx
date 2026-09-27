import { useEffect, useState } from "react";
import { Users as UsersIcon, ShieldCheck, XCircle } from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";

const COMMITTEE_ROLES = ["maintenance", "grievance", "technical_support"];

const COMMITTEE_LABELS = {
    technical_support: "Technical Support",
    maintenance: "Maintenance",
    grievance: "Grievance",
};

function committeeLabel(role) {
    return (
        COMMITTEE_LABELS[role] ||
        role.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    );
}

function formatDate(isoString) {
    if (!isoString) return "—";
    return new Date(isoString).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

export default function Users() {
    const [students, setStudents] = useState([]);
    const [committeeMembers, setCommitteeMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        loadUsers();
    }, []);

    const loadUsers = async () => {
        setLoading(true);
        setError(null);

        try {
            const [studentsRes, committeeRes] = await Promise.all([
                supabase
                    .from("students")
                    .select("id, name, usn, email, department, year_of_study, batch")
                    .order("name", { ascending: true }),
                supabase
                    .from("profiles")
                    .select("id, full_name, email, role, created_at")
                    .in("role", COMMITTEE_ROLES)
                    .order("role", { ascending: true }),
            ]);

            if (studentsRes.error) throw studentsRes.error;
            if (committeeRes.error) throw committeeRes.error;

            setStudents(studentsRes.data || []);
            setCommitteeMembers(committeeRes.data || []);
        } catch (err) {
            console.error(err);
            setError(err.message || "Failed to load users.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <h1 className="text-xl font-bold text-brand-navy mb-6">Users</h1>

            {error && (
                <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg flex items-center gap-2">
                    <XCircle className="w-4 h-4 shrink-0" /> {error}
                </div>
            )}

            {/* ---- Committee Members ---- */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm mb-8">
                <div className="flex items-center gap-2 px-6 py-4 border-b border-gray-100">
                    <ShieldCheck className="w-5 h-5 text-brand-blue" />
                    <h2 className="font-semibold text-brand-navy">
                        Committee Members {!loading && `(${committeeMembers.length})`}
                    </h2>
                </div>

                {loading ? (
                    <p className="text-sm text-gray-400 px-6 py-6">Loading…</p>
                ) : committeeMembers.length === 0 ? (
                    <p className="text-sm text-gray-400 px-6 py-6">No committee members found.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-gray-500 border-b border-gray-100">
                                    <th className="px-6 py-3 font-medium">Full Name</th>
                                    <th className="px-6 py-3 font-medium">Committee</th>
                                    <th className="px-6 py-3 font-medium">Email</th>
                                    <th className="px-6 py-3 font-medium">Joined</th>
                                </tr>
                            </thead>
                            <tbody>
                                {committeeMembers.map((m) => (
                                    <tr key={m.id} className="border-b border-gray-50 last:border-0">
                                        <td className="px-6 py-3 font-medium text-gray-800">{m.full_name || "—"}</td>
                                        <td className="px-6 py-3">
                                            <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                                                {committeeLabel(m.role)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-3 text-gray-500">{m.email || "—"}</td>
                                        <td className="px-6 py-3 text-gray-500">{formatDate(m.created_at)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* ---- Students ---- */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
                <div className="flex items-center gap-2 px-6 py-4 border-b border-gray-100">
                    <UsersIcon className="w-5 h-5 text-brand-blue" />
                    <h2 className="font-semibold text-brand-navy">
                        Students {!loading && `(${students.length})`}
                    </h2>
                </div>

                {loading ? (
                    <p className="text-sm text-gray-400 px-6 py-6">Loading…</p>
                ) : students.length === 0 ? (
                    <p className="text-sm text-gray-400 px-6 py-6">
                        No students yet. Use Bulk Import Students on the Dashboard to add some.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-gray-500 border-b border-gray-100">
                                    <th className="px-6 py-3 font-medium">Name</th>
                                    <th className="px-6 py-3 font-medium">USN</th>
                                    <th className="px-6 py-3 font-medium">Email</th>
                                    <th className="px-6 py-3 font-medium">Department</th>
                                    <th className="px-6 py-3 font-medium">Year/Semester</th>
                                    <th className="px-6 py-3 font-medium">Batch</th>
                                </tr>
                            </thead>
                            <tbody>
                                {students.map((s) => (
                                    <tr key={s.id} className="border-b border-gray-50 last:border-0">
                                        <td className="px-6 py-3 font-medium text-gray-800">{s.name || "—"}</td>
                                        <td className="px-6 py-3 text-gray-500 font-mono">{s.usn}</td>
                                        <td className="px-6 py-3 text-gray-500">{s.email || "—"}</td>
                                        <td className="px-6 py-3 text-gray-500">{s.department || "—"}</td>
                                        <td className="px-6 py-3 text-gray-500">{s.year_of_study || "—"}</td>
                                        <td className="px-6 py-3 text-gray-500">{s.batch || "—"}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
