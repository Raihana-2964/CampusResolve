import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient.js";

const STATUS_STYLES = {
    open: "bg-blue-100 text-blue-700",
    in_progress: "bg-amber-100 text-amber-700",
    resolved: "bg-green-100 text-green-700",
    rejected: "bg-red-100 text-red-700",
    closed: "bg-gray-100 text-gray-600",
};

function formatStatusLabel(status) {
    if (!status) return "Open";
    return status
        .split("_")
        .map((w) => w[0].toUpperCase() + w.slice(1))
        .join(" ");
}

const COMMITTEE_LABELS = {
    technical_support: "Technical Support",
    maintenance: "Maintenance Committee",
    grievance: "Grievance Committee",
};

export default function MyComplaints() {
    const [complaints, setComplaints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [expandedId, setExpandedId] = useState(null);

    useEffect(() => {
        const load = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) return;

                const { data, error: fetchError } = await supabase
                    .from("complaints")
                    .select("*")
                    .eq("student_id", user.id)
                    .order("id", { ascending: false }); // swap to created_at if that column exists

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
        return <p className="text-sm text-gray-500">Loading your complaints...</p>;
    }

    if (error) {
        return <p className="text-sm text-red-600">{error}</p>;
    }

    return (
        <div className="max-w-3xl mx-auto">
            <h1 className="text-2xl font-bold text-[#0f1f3d] mb-6">My Complaints</h1>

            {complaints.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-500 text-sm">
                    You haven't raised any complaints yet.
                </div>
            ) : (
                <div className="space-y-4">
                    {complaints.map((c) => {
                        const isOpen = expandedId === c.id;
                        const status = c.status || "open";
                        return (
                            <div
                                key={c.id}
                                className="bg-white border border-gray-200 rounded-xl overflow-hidden"
                            >
                                <button
                                    onClick={() => setExpandedId(isOpen ? null : c.id)}
                                    className="w-full flex items-center justify-between px-5 py-4 text-left"
                                >
                                    <div>
                                        <p className="text-xs font-mono text-gray-400">{c.complaint_code}</p>
                                        <p className="font-semibold text-[#0f1f3d]">{c.title}</p>
                                    </div>
                                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${STATUS_STYLES[status] || STATUS_STYLES.open}`}>
                                        {formatStatusLabel(status)}
                                    </span>
                                </button>

                                {isOpen && (
                                    <div className="border-t border-gray-100 px-5 py-4 grid grid-cols-2 gap-y-3 text-sm">
                                        <Detail label="Category" value={c.category} />
                                        <Detail
                                            label="Assigned To"
                                            value={COMMITTEE_LABELS[c.assigned_committee] || c.assigned_committee || "—"}
                                        />
                                        <Detail label="Status" value={formatStatusLabel(status)} />
                                        <Detail label="Priority" value={c.priority} />
                                        <Detail
                                            label="Submitted On"
                                            value={c.created_at ? new Date(c.created_at).toLocaleString() : "—"}
                                        />
                                        <Detail label="Location" value={c.location || "—"} />

                                        <div className="col-span-2">
                                            <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Description</p>
                                            <p className="text-gray-700">{c.description || "No description provided."}</p>
                                        </div>

                                        {c.image_url && (
                                            <div className="col-span-2">
                                                <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Attachment</p>
                                                <img
                                                    src={c.image_url}
                                                    alt="Complaint attachment"
                                                    className="w-24 h-24 object-cover rounded-lg border border-gray-200"
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

function Detail({ label, value }) {
    return (
        <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">{label}</p>
            <p className="text-gray-700">{value}</p>
        </div>
    );
}