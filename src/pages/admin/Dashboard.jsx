import { useEffect, useState } from "react";
import { UploadCloud, CheckCircle, XCircle } from "lucide-react";
import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    BarChart,
    Bar,
    Cell,
} from "recharts";
import { supabase } from "../../lib/supabaseClient.js";

// Your Supabase project's Edge Functions base URL.
const FUNCTIONS_URL = "https://gmebknchiuqoytjnmhuz.supabase.co/functions/v1";

const HEADER_ALIASES = {
    name: "full_name",
    fullname: "full_name",
    "full name": "full_name",
    semester: "year_of_study",
    "year of study": "year_of_study",
    dept: "department",
};

// Distinct colors for the "Complaints by Committee" bars.
const BAR_COLORS = ["#1d4ed8", "#d97706", "#059669", "#dc2626", "#7c3aed", "#0891b2"];

// profiles.role values that are NOT committees (everything else in profiles is a committee).
const NON_COMMITTEE_ROLES = ["student", "admin"];

// complaints.assigned_committee stores the raw code (e.g. "technical_support").
// Map it to a friendly label for the chart; unknown codes get title-cased automatically.
const COMMITTEE_LABELS = {
    technical_support: "Technical Support",
    maintenance: "Maintenance",
    grievance: "Grievance",
};

function committeeLabel(code) {
    if (!code) return "Unassigned";
    return (
        COMMITTEE_LABELS[code] ||
        code.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    );
}

// Statuses that mean a committee has already started working the complaint.
// Anything NOT in this list (e.g. "pending", "open", "new"...) counts as
// "Pending" — i.e. not yet taken up by a committee.
const ACTIVE_OR_DONE_STATUSES = ["in_progress", "resolved", "closed", "rejected"];

// Builds an array of the last `days` calendar days ending at `endDate` (inclusive),
// as YYYY-MM-DD, oldest first. Ending at the latest complaint's own date (rather than
// today's real date) means the chart still shows real data even for older test/demo data.
function lastNDays(days, endDate = new Date()) {
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
        const d = new Date(endDate);
        d.setDate(d.getDate() - i);
        out.push(d.toISOString().slice(0, 10));
    }
    return out;
}

function formatDayLabel(isoDate) {
    const d = new Date(isoDate + "T00:00:00");
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function Dashboard() {
    // ---- Bulk import state ----
    const [csvFile, setCsvFile] = useState(null);
    const [importLoading, setImportLoading] = useState(false);
    const [importResult, setImportResult] = useState(null);
    const [undoLoading, setUndoLoading] = useState(false);
    const [undoDone, setUndoDone] = useState(false);

    // ---- Stat cards + chart state ----
    const [stats, setStats] = useState({ students: 0, committees: 0, complaints: 0, pending: 0 });
    const [statsLoading, setStatsLoading] = useState(true);
    const [statsError, setStatsError] = useState(null);
    const [overTimeData, setOverTimeData] = useState([]);
    const [byCommitteeData, setByCommitteeData] = useState([]);

    useEffect(() => {
        loadDashboardData();
    }, []);

    const loadDashboardData = async () => {
        setStatsLoading(true);
        setStatsError(null);

        try {
            const [
                studentsRes,
                committeeProfilesRes,
                complaintsCountRes,
                pendingRes,
                complaintsRes,
            ] = await Promise.all([
                supabase.from("students").select("id", { count: "exact", head: true }),
                // Committees aren't a separate table here — every profile whose role
                // isn't student/admin represents one committee.
                supabase.from("profiles").select("role").not("role", "in", `(${NON_COMMITTEE_ROLES.join(",")})`),
                supabase.from("complaints").select("id", { count: "exact", head: true }),
                // Pending = not yet taken up by a committee (status isn't in_progress/resolved/closed/rejected).
                supabase
                    .from("complaints")
                    .select("id", { count: "exact", head: true })
                    .not("status", "in", `(${ACTIVE_OR_DONE_STATUSES.join(",")})`),
                // Pull raw rows once; we derive both charts from this single fetch.
                supabase
                    .from("complaints")
                    .select("id, assigned_committee, created_at, status")
                    .order("created_at", { ascending: true }),
            ]);

            if (studentsRes.error) throw studentsRes.error;
            if (committeeProfilesRes.error) throw committeeProfilesRes.error;
            if (complaintsCountRes.error) throw complaintsCountRes.error;
            if (pendingRes.error) throw pendingRes.error;
            if (complaintsRes.error) throw complaintsRes.error;

            const committeeRoles = new Set((committeeProfilesRes.data || []).map((p) => p.role));
            const complaints = complaintsRes.data || [];

            setStats({
                students: studentsRes.count || 0,
                committees: committeeRoles.size,
                complaints: complaintsCountRes.count || 0,
                pending: pendingRes.count || 0,
            });

            // ---- Complaints Over Time: last 14 days of activity ----
            // Anchor the window to the most recent complaint's date (not "today"),
            // so historical/demo data still shows up instead of an empty chart.
            const latestComplaintDate = complaints.length
                ? new Date(Math.max(...complaints.map((c) => new Date(c.created_at).getTime())))
                : new Date();
            const days = lastNDays(14, latestComplaintDate);
            const dayCounts = Object.fromEntries(days.map((d) => [d, 0]));
            complaints.forEach((c) => {
                const day = (c.created_at || "").slice(0, 10);
                if (day in dayCounts) dayCounts[day] += 1;
            });
            setOverTimeData(
                days.map((d) => ({ date: formatDayLabel(d), count: dayCounts[d] }))
            );

            // ---- Complaints by Committee ----
            const countsByCommittee = {};
            complaints.forEach((c) => {
                const name = committeeLabel(c.assigned_committee);
                countsByCommittee[name] = (countsByCommittee[name] || 0) + 1;
            });
            setByCommitteeData(
                Object.entries(countsByCommittee).map(([name, count]) => ({ name, count }))
            );
        } catch (error) {
            console.error(error);
            setStatsError(error.message || "Failed to load dashboard data.");
        } finally {
            setStatsLoading(false);
        }
    };

    const statCards = [
        { label: "Students", value: stats.students, color: "text-blue-700", bg: "bg-blue-50" },
        { label: "Committees", value: stats.committees, color: "text-amber-700", bg: "bg-amber-50" },
        { label: "Complaints", value: stats.complaints, color: "text-green-700", bg: "bg-green-50" },
        { label: "Pending", value: stats.pending, color: "text-red-700", bg: "bg-red-50" },
    ];

    // ---- Bulk import handlers (unchanged behavior) ----
    const handleFileUpload = (e) => {
        setCsvFile(e.target.files[0]);
        setImportResult(null);
        setUndoDone(false);
    };

    const parseCSV = async (file) => {
        const text = await file.text();
        const rows = text.split("\n").map((row) => row.trim()).filter(Boolean);
        if (rows.length < 2) return [];

        const headers = rows[0]
            .split(",")
            .map((h) => h.trim().toLowerCase())
            .map((h) => HEADER_ALIASES[h] || h);

        const data = [];

        for (let i = 1; i < rows.length; i++) {
            const values = rows[i].split(",").map((v) => v.trim());
            const rowData = {};
            headers.forEach((header, index) => {
                rowData[header] = values[index];
            });
            if (rowData.email && rowData.usn) {
                data.push(rowData);
            }
        }
        return data;
    };

    const handleImport = async () => {
        if (!csvFile) return;
        setImportLoading(true);
        setImportResult(null);
        setUndoDone(false);

        try {
            const students = await parseCSV(csvFile);
            if (students.length === 0) {
                setImportResult({ error: "No valid rows found in CSV." });
                setImportLoading(false);
                return;
            }

            const { data: { session } } = await supabase.auth.getSession();

            const response = await fetch(`${FUNCTIONS_URL}/admin-bulk-import-students`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({ students }),
            });

            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Import failed");

            setImportResult({ success: result.success, failed: result.failed });
            // Refresh the student count / charts now that new students exist.
            loadDashboardData();
        } catch (error) {
            setImportResult({ error: error.message });
        } finally {
            setImportLoading(false);
        }
    };

    const handleUndoImport = async () => {
        if (!importResult?.success?.length) return;
        setUndoLoading(true);

        try {
            const ids = importResult.success.map((s) => s.id);
            const { data: { session } } = await supabase.auth.getSession();

            const response = await fetch(`${FUNCTIONS_URL}/admin-undo-bulk-import`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({ ids }),
            });

            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Undo failed");

            setUndoDone(true);
            setImportResult({
                success: [],
                undone: result.success?.length || 0,
                undoFailed: result.failed || [],
            });
            // Recompute stat cards / charts now that those students are gone.
            loadDashboardData();
        } catch (error) {
            setImportResult((prev) => ({ ...prev, undoError: error.message }));
        } finally {
            setUndoLoading(false);
        }
    };

    return (
        <div>
            <h1 className="text-xl font-bold text-brand-navy mb-6">Dashboard</h1>

            {statsError && (
                <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg flex items-center gap-2">
                    <XCircle className="w-4 h-4 shrink-0" /> {statsError}
                </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                {statCards.map(({ label, value, color, bg }) => (
                    <div key={label} className={`rounded-xl p-5 ${bg}`}>
                        <p className={`text-sm font-medium ${color}`}>{label}</p>
                        <p className={`text-3xl font-bold mt-1 ${color}`}>
                            {statsLoading ? "…" : value}
                        </p>
                    </div>
                ))}
            </div>

            {/* ---- Charts ---- */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                    <h2 className="font-semibold text-brand-navy mb-4">Complaints Over Time</h2>
                    {statsLoading ? (
                        <div className="h-56 flex items-center justify-center text-sm text-gray-400">
                            Loading…
                        </div>
                    ) : overTimeData.every((d) => d.count === 0) ? (
                        <div className="h-56 flex items-center justify-center text-sm text-gray-400">
                            No complaints in the last 14 days.
                        </div>
                    ) : (
                        <div className="h-56">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={overTimeData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                    <XAxis dataKey="date" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={28} />
                                    <Tooltip />
                                    <Line
                                        type="monotone"
                                        dataKey="count"
                                        stroke="#1d4ed8"
                                        strokeWidth={2}
                                        dot={false}
                                        name="Complaints"
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>

                <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                    <h2 className="font-semibold text-brand-navy mb-4">Complaints by Committee</h2>
                    {statsLoading ? (
                        <div className="h-56 flex items-center justify-center text-sm text-gray-400">
                            Loading…
                        </div>
                    ) : byCommitteeData.length === 0 ? (
                        <div className="h-56 flex items-center justify-center text-sm text-gray-400">
                            No complaints to display yet.
                        </div>
                    ) : (
                        <div className="h-56">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={byCommitteeData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={28} />
                                    <Tooltip />
                                    <Bar dataKey="count" name="Complaints" radius={[4, 4, 0, 0]}>
                                        {byCommitteeData.map((_, index) => (
                                            <Cell key={index} fill={BAR_COLORS[index % BAR_COLORS.length]} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>
            </div>

            {/* ---- Bulk Import Students (only card retained from the original row) ---- */}
            <div className="grid grid-cols-1 gap-6">
                <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                        <UploadCloud className="w-5 h-5 text-brand-blue" />
                        <h2 className="font-semibold text-brand-navy">Bulk Import Students</h2>
                    </div>
                    <p className="text-gray-500 text-sm mb-4">
                        Upload a CSV file with columns: <code>full_name (or name), usn, password, email, department, year_of_study (or semester), batch</code>. The <code>password</code> column is the login password you're assigning each student.
                    </p>
                    <div className="flex gap-3 items-center mb-4">
                        <input
                            type="file"
                            accept=".csv"
                            onChange={handleFileUpload}
                            className="block w-full text-sm text-gray-500
                                file:mr-4 file:py-2 file:px-4
                                file:rounded-lg file:border-0
                                file:text-sm file:font-semibold
                                file:bg-blue-50 file:text-brand-blue
                                hover:file:bg-blue-100"
                        />
                        <button
                            onClick={handleImport}
                            disabled={!csvFile || importLoading}
                            className="px-4 py-2 bg-brand-navy text-white rounded-lg text-sm font-medium disabled:opacity-50"
                        >
                            {importLoading ? "Importing..." : "Import"}
                        </button>
                    </div>

                    {importResult && (
                        <div className="mt-4 p-4 bg-gray-50 rounded-lg text-sm">
                            {importResult.error ? (
                                <p className="text-red-600 flex items-center gap-2"><XCircle className="w-4 h-4" /> {importResult.error}</p>
                            ) : undoDone ? (
                                <div>
                                    <p className="text-gray-700 font-medium flex items-center gap-2 mb-1">
                                        <CheckCircle className="w-4 h-4 text-green-600" /> Import undone — {importResult.undone} student account(s) removed.
                                    </p>
                                    {importResult.undoFailed?.length > 0 && (
                                        <p className="text-red-600 mt-1">
                                            {importResult.undoFailed.length} account(s) couldn't be removed automatically. Check them manually under Users.
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <div>
                                    <p className="text-green-600 font-medium flex items-center gap-2 mb-2">
                                        <CheckCircle className="w-4 h-4" /> Successfully imported {importResult.success.length} students.
                                    </p>
                                    {importResult.failed?.length > 0 && (
                                        <div className="text-red-600 mb-3">
                                            <p className="font-medium mb-1">Failed ({importResult.failed.length}):</p>
                                            <ul className="list-disc pl-5 max-h-32 overflow-y-auto">
                                                {importResult.failed.map((f, i) => (
                                                    <li key={i}>{f.row.email || f.row.usn}: {f.reason}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                    {importResult.success.length > 0 && (
                                        <>
                                            <p className="text-gray-500 text-xs mb-2">
                                                Wrong file? You can remove the students just imported.
                                            </p>
                                            <button
                                                onClick={handleUndoImport}
                                                disabled={undoLoading}
                                                className="px-4 py-2 border border-red-300 text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 disabled:opacity-50"
                                            >
                                                {undoLoading ? "Undoing..." : `Undo Import (${importResult.success.length})`}
                                            </button>
                                            {importResult.undoError && (
                                                <p className="text-red-600 mt-2 flex items-center gap-2">
                                                    <XCircle className="w-4 h-4" /> {importResult.undoError}
                                                </p>
                                            )}
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
