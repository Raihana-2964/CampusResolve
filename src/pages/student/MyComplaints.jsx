import { useEffect, useState } from "react";
import {
    ChevronDown,
    Inbox,
    Clock,
    CheckCircle2,
    XCircle,
    AlertCircle,
    MapPin,
    Tag,
    Calendar,
    Users,
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";

const STATUS_STYLES = {
    open: { badge: "bg-blue-50 text-blue-700 border-blue-200", icon: AlertCircle, iconBg: "bg-blue-100", iconColor: "text-blue-600" },
    in_progress: { badge: "bg-amber-50 text-amber-700 border-amber-200", icon: Clock, iconBg: "bg-amber-100", iconColor: "text-amber-600" },
    resolved: { badge: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: CheckCircle2, iconBg: "bg-emerald-100", iconColor: "text-emerald-600" },
    rejected: { badge: "bg-red-50 text-red-700 border-red-200", icon: XCircle, iconBg: "bg-red-100", iconColor: "text-red-600" },
    closed: { badge: "bg-gray-100 text-gray-600 border-gray-200", icon: CheckCircle2, iconBg: "bg-gray-100", iconColor: "text-gray-500" },
};

const PRIORITY_STYLES = {
    high: "bg-red-100 text-red-700",
    medium: "bg-amber-100 text-amber-700",
    low: "bg-gray-100 text-gray-600",
};

function formatStatusLabel(status) {
    if (!status) return "Open";
    return status.split("_").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
}

const COMMITTEE_LABELS = {
    technical_support: "Technical Support",
    maintenance: "Maintenance Committee",
    grievance: "Grievance Committee",
    food_maintenance: "Food Maintenance Committee",
    food_maintenance_committee: "Food Maintenance Committee",
};

export default function MyComplaints() {
    const [complaints, setComplaints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [expandedId, setExpandedId] = useState(null);
    const [activeFilter, setActiveFilter] = useState("all");

    useEffect(() => {
        const load = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) return;

                const { data, error: fetchError } = await supabase
                    .from("complaints")
                    .select("*")
                    .eq("student_id", user.id)
                    .order("id", { ascending: false });

                if (fetchError) throw fetchError;
                setComplaints(data || []);
            } catch (err) {
                console.error(err);
                setError("Couldn't load your complaints. Please try again.");
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    if (loading) {
        return (
            <div className="max-w-5xl mx-auto">
                <div className="flex items-center justify-center py-24">
                    <div className="flex flex-col items-center gap-3">
                        <div className="w-8 h-8 border-4 border-brand-blue border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-sm text-gray-500 font-medium">Loading your complaints...</p>
                    </div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="max-w-5xl mx-auto">
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-600">
                    {error}
                </div>
            </div>
        );
    }

    const counts = {
        all: complaints.length,
        open: complaints.filter((c) => (c.status || "open") === "open").length,
        in_progress: complaints.filter((c) => c.status === "in_progress").length,
        resolved: complaints.filter((c) => c.status === "resolved").length,
        rejected: complaints.filter((c) => c.status === "rejected").length,
    };

    const filtered = complaints.filter((c) => {
        if (activeFilter === "all") return true;
        return (c.status || "open") === activeFilter;
    });

    const filters = [
        { key: "all", label: "All" },
        { key: "open", label: "Open" },
        { key: "in_progress", label: "In Progress" },
        { key: "resolved", label: "Resolved" },
        { key: "rejected", label: "Rejected" },
    ];

    return (
        <div className="max-w-5xl mx-auto">
            <div className="mb-6">
                <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">My Complaints</h1>
                <p className="text-sm text-gray-500 mt-1">Track the status of everything you've submitted</p>
            </div>

            {/* Stat cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total</p>
                    <p className="text-2xl font-bold mt-1 text-brand-navy">{counts.all}</p>
                </div>
                <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Open</p>
                    <p className="text-2xl font-bold mt-1 text-blue-600">{counts.open}</p>
                </div>
                <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">In Progress</p>
                    <p className="text-2xl font-bold mt-1 text-amber-600">{counts.in_progress}</p>
                </div>
                <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Resolved</p>
                    <p className="text-2xl font-bold mt-1 text-emerald-600">{counts.resolved}</p>
                </div>
            </div>

            {/* Main card */}
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
                <div className="px-6 pt-5 pb-4 border-b border-gray-100 flex flex-wrap items-center gap-2">
                    {filters.map((f) => (
                        <button
                            key={f.key}
                            onClick={() => setActiveFilter(f.key)}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${activeFilter === f.key
                                    ? "bg-brand-navy text-white shadow-sm"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                }`}
                        >
                            {f.label}
                            {counts[f.key] !== undefined && (
                                <span className={`ml-1.5 ${activeFilter === f.key ? "text-blue-200" : "text-gray-400"}`}>
                                    {counts[f.key]}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                {filtered.length === 0 ? (
                    <div className="py-20 text-center">
                        <div className="w-16 h-16 bg-blue-50 text-brand-blue rounded-2xl flex items-center justify-center mx-auto mb-4 border border-blue-100">
                            <Inbox className="w-8 h-8" />
                        </div>
                        <h3 className="text-base font-semibold text-gray-800 mb-1">
                            {activeFilter === "all" ? "No complaints yet" : "Nothing here"}
                        </h3>
                        <p className="text-sm text-gray-500 max-w-sm mx-auto">
                            {activeFilter === "all"
                                ? "You haven't raised any complaints yet. Use \"Raise Complaint\" to get started."
                                : "No complaints match this filter right now."}
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {filtered.map((c) => {
                            const isOpen = expandedId === c.id;
                            const status = c.status || "open";
                            const style = STATUS_STYLES[status] || STATUS_STYLES.open;
                            const StatusIcon = style.icon;

                            return (
                                <div key={c.id}>
                                    <button
                                        onClick={() => setExpandedId(isOpen ? null : c.id)}
                                        className="w-full flex items-center gap-4 text-left px-6 py-5 hover:bg-gray-50 transition-colors"
                                    >
                                        <div className={`w-11 h-11 rounded-xl ${style.iconBg} flex items-center justify-center shrink-0`}>
                                            <StatusIcon className={`w-5 h-5 ${style.iconColor}`} />
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-0.5">
                                                <span className="text-xs font-mono text-gray-400">{c.complaint_code}</span>
                                                {c.priority && (
                                                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${PRIORITY_STYLES[c.priority] || PRIORITY_STYLES.low}`}>
                                                        {c.priority}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="font-semibold text-gray-900 truncate">{c.title}</p>
                                        </div>

                                        <span className={`shrink-0 text-xs font-semibold px-3 py-1 rounded-full border ${style.badge}`}>
                                            {formatStatusLabel(status)}
                                        </span>

                                        <ChevronDown
                                            className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                                        />
                                    </button>

                                    {isOpen && (
                                        <div className="px-6 pb-6">
                                            <div className="bg-gray-50 rounded-xl border border-gray-200 p-5">
                                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 mb-5">
                                                    <Detail icon={Tag} label="Category" value={c.category || "—"} />
                                                    <Detail icon={Users} label="Assigned To" value={COMMITTEE_LABELS[c.assigned_committee] || c.assigned_committee || "—"} />
                                                    <Detail icon={MapPin} label="Location" value={c.location || "—"} />
                                                    <Detail
                                                        icon={Calendar}
                                                        label="Submitted On"
                                                        value={c.created_at ? new Date(c.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                                                    />
                                                </div>

                                                <div className="mb-5">
                                                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Description</p>
                                                    <p className="text-sm text-gray-700 leading-relaxed">
                                                        {c.description || "No description provided."}
                                                    </p>
                                                </div>

                                                {(c.image_url || c.in_progress_image_url || c.resolution_image_url) && (
                                                    <div className="flex flex-wrap gap-6 pt-4 border-t border-gray-200">
                                                        {c.image_url && (
                                                            <div>
                                                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                                                                    Attachment
                                                                </p>
                                                                <img
                                                                    src={c.image_url}
                                                                    alt="Complaint attachment"
                                                                    className="w-28 h-28 object-cover rounded-lg border border-gray-200"
                                                                />
                                                            </div>
                                                        )}

                                                        {c.in_progress_image_url && (
                                                            <div>
                                                                <p className="text-xs font-semibold text-amber-600 uppercase tracking-wide mb-2">
                                                                    Work In Progress Proof
                                                                </p>
                                                                <img
                                                                    src={c.in_progress_image_url}
                                                                    alt="Work in progress proof"
                                                                    className="w-28 h-28 object-cover rounded-lg border border-amber-200"
                                                                />
                                                            </div>
                                                        )}

                                                        {c.resolution_image_url && (
                                                            <div>
                                                                <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wide mb-2">
                                                                    Resolution Proof
                                                                </p>
                                                                <img
                                                                    src={c.resolution_image_url}
                                                                    alt="Resolution proof"
                                                                    className="w-28 h-28 object-cover rounded-lg border border-emerald-200"
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

function Detail({ icon: Icon, label, value }) {
    return (
        <div className="flex items-start gap-2">
            <Icon className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
            <div>
                <p className="text-[11px] text-gray-400 uppercase tracking-wide">{label}</p>
                <p className="text-sm text-gray-700 font-medium">{value}</p>
            </div>
        </div>
    );
}