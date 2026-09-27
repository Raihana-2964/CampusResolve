import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    LogOut,
    Inbox,
    CheckCircle2,
    Clock,
    AlertCircle,
    Wrench,
    Laptop,
    Scale,
    ShieldCheck,
    User,
    Mail,
    MapPin,
    Camera,
    X,
    Utensils,
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";

const COMMITTEE_INFO = {
    technical_support: {
        label: "Technical Support Committee",
        icon: Laptop,
        description: "Handle IT infrastructure, network issues, portal problems, and classroom tech equipment.",
        badgeColor: "bg-blue-100 text-blue-800 border-blue-200",
    },
    maintenance: {
        label: "Maintenance Committee",
        icon: Wrench,
        description: "Oversee campus physical facilities, electricity, plumbing, cleanliness, and infrastructure repairs.",
        badgeColor: "bg-amber-100 text-amber-800 border-amber-200",
    },
    grievance: {
        label: "Grievance Committee",
        icon: Scale,
        description: "Review academic grievances, administrative issues, student welfare, and disciplinary matters.",
        badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200",
    },
    food_maintenance: {
        label: "Food Maintenance Committee",
        icon: Utensils,
        description: "Handles mess and canteen food quality, hygiene, menu complaints, and dining hall maintenance issues.",
        badgeColor: "bg-purple-100 text-purple-800 border-purple-200",
    },
    food_maintenance_committee: {
        label: "Food Maintenance Committee",
        icon: Utensils,
        description: "Handles mess and canteen food quality, hygiene, menu complaints, and dining hall maintenance issues.",
        badgeColor: "bg-purple-100 text-purple-800 border-purple-200",
    },
};

const PRIORITY_STYLES = {
    high: "bg-red-100 text-red-700",
    medium: "bg-amber-100 text-amber-700",
    low: "bg-gray-100 text-gray-600",
};

const STATUS_STYLES = {
    open: "bg-blue-100 text-blue-700",
    in_progress: "bg-indigo-100 text-indigo-700",
    resolved: "bg-emerald-100 text-emerald-700",
    rejected: "bg-red-100 text-red-700",
};

const STATUS_MESSAGES = {
    in_progress: (code) => `Your complaint ${code} has been accepted and is now in progress.`,
    resolved: (code) => `Your complaint ${code} has been resolved.`,
    rejected: (code) => `Your complaint ${code} has been reviewed and rejected.`,
};

function statusLabel(status) {
    if (!status) return "Open";
    return status.split("_").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
}

export default function CommitteeDashboard() {
    const [email, setEmail] = useState("");
    const [profile, setProfile] = useState(null);
    const [complaints, setComplaints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("all");
    const [actingId, setActingId] = useState(null);
    const [acceptingId, setAcceptingId] = useState(null);
    const [inProgressFile, setInProgressFile] = useState(null);
    const [resolvingId, setResolvingId] = useState(null);
    const [resolutionFile, setResolutionFile] = useState(null);
    const [lightboxImage, setLightboxImage] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "Escape") setLightboxImage(null);
        };
        if (lightboxImage) {
            window.addEventListener("keydown", handleKeyDown);
        }
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [lightboxImage]);

    useEffect(() => {
        const loadCommitteeData = async () => {
            try {
                const { data: { user }, error: userError } = await supabase.auth.getUser();
                if (userError || !user) {
                    navigate("/login/committee");
                    return;
                }

                setEmail(user.email || "");

                const { data: profileData, error: profileError } = await supabase
                    .from("profiles")
                    .select("full_name, role")
                    .eq("id", user.id)
                    .single();

                if (profileError) console.error("Error loading profile:", profileError);
                setProfile(profileData || null);

                if (profileData?.role) {
                    const { data: complaintsData, error: complaintsError } = await supabase
                        .from("complaints")
                        .select("*")
                        .eq("assigned_committee", profileData.role)
                        .order("id", { ascending: false });

                    if (complaintsError) console.error("Error loading complaints:", complaintsError);
                    setComplaints(complaintsData || []);
                }
            } catch (err) {
                console.error("Unexpected error loading dashboard:", err);
            } finally {
                setLoading(false);
            }
        };

        loadCommitteeData();
    }, [navigate]);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        navigate("/login/committee");
    };

    const createNotification = async (complaint, newStatus, imageUrl = null) => {
        if (!complaint || !STATUS_MESSAGES[newStatus]) return;
        const payload = {
            student_id: complaint.student_id,
            complaint_id: complaint.id,
            complaint_code: complaint.complaint_code,
            message: STATUS_MESSAGES[newStatus](complaint.complaint_code),
            type: "status_update",
        };
        if (imageUrl) {
            payload.image_url = imageUrl;
        }

        const { error: notifError } = await supabase.from("notifications").insert(payload);
        if (notifError && imageUrl) {
            console.warn("Notification insert with image_url failed, retrying without image_url:", notifError.message);
            delete payload.image_url;
            await supabase.from("notifications").insert(payload);
        } else if (notifError) {
            console.error("Error creating notification:", notifError);
        }
    };

    const handleStatusUpdate = async (id, newStatus) => {
        setActingId(id);
        try {
            const complaint = complaints.find((c) => c.id === id);

            const { error } = await supabase
                .from("complaints")
                .update({ status: newStatus })
                .eq("id", id);
            if (error) throw error;

            await createNotification(complaint, newStatus);

            setComplaints((prev) =>
                prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c))
            );
        } catch (err) {
            console.error("Error updating status:", err);
        } finally {
            setActingId(null);
        }
    };

    const handleConfirmAccept = async (id, skipPhoto = false) => {
        setActingId(id);
        try {
            const complaint = complaints.find((c) => c.id === id);
            let in_progress_image_url = null;

            if (!skipPhoto && inProgressFile) {
                const fileExt = inProgressFile.name.split(".").pop();
                const filePath = `in-progress/${id}-${Date.now()}.${fileExt}`;
                const { error: uploadError } = await supabase.storage
                    .from("complaint-images")
                    .upload(filePath, inProgressFile);
                if (uploadError) {
                    console.error("Storage upload error:", uploadError);
                    throw uploadError;
                }

                const { data: publicUrlData } = supabase.storage
                    .from("complaint-images")
                    .getPublicUrl(filePath);
                in_progress_image_url = publicUrlData.publicUrl;
            }

            const updatePayload = { status: "in_progress" };
            if (in_progress_image_url) {
                updatePayload.in_progress_image_url = in_progress_image_url;
            }

            let { error: updateError } = await supabase
                .from("complaints")
                .update(updatePayload)
                .eq("id", id);

            if (updateError && in_progress_image_url) {
                console.warn("Update with in_progress_image_url failed, falling back to status update:", updateError.message);
                const fallbackRes = await supabase
                    .from("complaints")
                    .update({ status: "in_progress" })
                    .eq("id", id);
                if (fallbackRes.error) throw fallbackRes.error;
            } else if (updateError) {
                throw updateError;
            }

            await createNotification(complaint, "in_progress", in_progress_image_url);

            setComplaints((prev) =>
                prev.map((c) =>
                    c.id === id
                        ? { ...c, status: "in_progress", in_progress_image_url: in_progress_image_url || c.in_progress_image_url }
                        : c
                )
            );
            setAcceptingId(null);
            setInProgressFile(null);
        } catch (err) {
            console.error("Error accepting complaint:", err);
            alert("Could not accept complaint: " + (err.message || "Unknown error"));
        } finally {
            setActingId(null);
        }
    };

    const handleConfirmResolve = async (id) => {
        if (!resolutionFile) return;
        setActingId(id);
        try {
            const complaint = complaints.find((c) => c.id === id);

            const fileExt = resolutionFile.name.split(".").pop();
            const filePath = `resolutions/${id}-${Date.now()}.${fileExt}`;
            const { error: uploadError } = await supabase.storage
                .from("complaint-images")
                .upload(filePath, resolutionFile);
            if (uploadError) throw uploadError;

            const { data: publicUrlData } = supabase.storage
                .from("complaint-images")
                .getPublicUrl(filePath);
            const resolution_image_url = publicUrlData.publicUrl;

            const { error } = await supabase
                .from("complaints")
                .update({ status: "resolved", resolution_image_url })
                .eq("id", id);
            if (error) throw error;

            await createNotification(complaint, "resolved", resolution_image_url);

            setComplaints((prev) =>
                prev.map((c) => (c.id === id ? { ...c, status: "resolved", resolution_image_url } : c))
            );
            setResolvingId(null);
            setResolutionFile(null);
        } catch (err) {
            console.error("Error resolving complaint:", err);
        } finally {
            setActingId(null);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-500">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-4 border-brand-blue border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-sm font-medium">Loading committee dashboard...</p>
                </div>
            </div>
        );
    }

    const commKey = profile?.role || "";
    const info = COMMITTEE_INFO[commKey] || {
        label: commKey ? commKey.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) + " Committee" : "Committee Dashboard",
        icon: ShieldCheck,
        description: "Review and resolve complaints assigned to your committee.",
        badgeColor: "bg-gray-100 text-gray-800 border-gray-200",
    };
    const IconComponent = info.icon;

    const filtered = complaints.filter((c) => {
        if (activeTab === "all") return true;
        if (activeTab === "pending") return (c.status || "open") === "open";
        return c.status === activeTab;
    });

    const stats = [
        { label: "Total Assigned", value: complaints.length, icon: Inbox, color: "text-blue-600", bg: "bg-blue-50" },
        { label: "Pending Review", value: complaints.filter((c) => (c.status || "open") === "open").length, icon: Clock, color: "text-amber-600", bg: "bg-amber-50" },
        { label: "In Progress", value: complaints.filter((c) => c.status === "in_progress").length, icon: AlertCircle, color: "text-indigo-600", bg: "bg-indigo-50" },
        { label: "Resolved", value: complaints.filter((c) => c.status === "resolved").length, icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50" },
    ];

    return (
        <div className="min-h-screen bg-[#f4f7fe]">
            <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-brand-navy flex items-center justify-center text-white font-bold text-lg shadow-sm">
                            CR
                        </div>
                        <div>
                            <span className="font-bold text-brand-navy tracking-tight text-lg">CampusResolve</span>
                            <span className="ml-2 text-xs font-semibold uppercase px-2 py-0.5 rounded bg-brand-tint text-brand-blue border border-blue-200">
                                Committee Portal
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="hidden sm:flex flex-col text-right">
                            <span className="text-sm font-semibold text-gray-800">
                                {profile?.full_name || email.split("@")[0] || "Committee Member"}
                            </span>
                            <span className="text-xs text-gray-500">{info.label}</span>
                        </div>

                        <button
                            onClick={handleLogout}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors border border-red-100"
                            title="Sign out of your account"
                        >
                            <LogOut className="w-4 h-4" />
                            <span>Sign Out</span>
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-200 mb-8 relative overflow-hidden">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                        <div className="space-y-2 max-w-2xl">
                            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border ${info.badgeColor}`}>
                                <IconComponent className="w-3.5 h-3.5" />
                                <span>{info.label}</span>
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-navy tracking-tight">
                                {info.label}
                            </h1>
                            <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                                {info.description}
                            </p>
                        </div>

                        <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 sm:min-w-[280px] text-xs space-y-2">
                            <div className="font-semibold text-gray-700 uppercase tracking-wider text-[11px] mb-2">
                                Member Information
                            </div>
                            <div className="flex items-center gap-2 text-gray-700">
                                <User className="w-4 h-4 text-gray-400 shrink-0" />
                                <span className="font-medium">{profile?.full_name || "Not specified"}</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-700">
                                <Mail className="w-4 h-4 text-gray-400 shrink-0" />
                                <span className="truncate">{email || "No email"}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    {stats.map(({ label, value, icon: StatIcon, color, bg }) => (
                        <div
                            key={label}
                            className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm flex items-center justify-between"
                        >
                            <div>
                                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</p>
                                <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
                            </div>
                            <div className={`w-11 h-11 rounded-xl ${bg} flex items-center justify-center`}>
                                <StatIcon className={`w-5 h-5 ${color}`} />
                            </div>
                        </div>
                    ))}
                </div>

                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                    <div className="p-6 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h2 className="text-lg font-bold text-brand-navy">Assigned Complaints</h2>
                            <p className="text-xs text-gray-500 mt-0.5">
                                Review, investigate, and update status of student complaints
                            </p>
                        </div>

                        <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg text-xs font-medium text-gray-600">
                            {["all", "pending", "in_progress", "resolved"].map((tab) => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    className={`px-3 py-1.5 rounded-md capitalize transition-all ${activeTab === tab
                                            ? "bg-white text-brand-navy shadow-sm font-semibold"
                                            : "hover:text-gray-900"
                                        }`}
                                >
                                    {tab.replace("_", " ")}
                                </button>
                            ))}
                        </div>
                    </div>

                    {filtered.length === 0 ? (
                        <div className="p-12 text-center">
                            <div className="w-16 h-16 bg-blue-50 text-brand-blue rounded-2xl flex items-center justify-center mx-auto mb-4 border border-blue-100">
                                <Inbox className="w-8 h-8" />
                            </div>
                            <h3 className="text-base font-semibold text-gray-900 mb-1">
                                No Complaints Found
                            </h3>
                            <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
                                There are currently no complaints in this view for the{" "}
                                <span className="font-medium text-gray-700">{info.label}</span>.
                                New student submissions will automatically appear here for review.
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {filtered.map((c) => {
                                const status = c.status || "open";
                                const isResolving = resolvingId === c.id;
                                const isAccepting = acceptingId === c.id;
                                return (
                                    <div key={c.id} className="p-6">
                                        <div className="flex flex-col md:flex-row md:items-start gap-4">
                                            <div className="flex-1">
                                                <div className="flex flex-wrap items-center gap-2 mb-1">
                                                    <span className="text-xs font-mono text-gray-400">{c.complaint_code}</span>
                                                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${PRIORITY_STYLES[c.priority] || PRIORITY_STYLES.low}`}>
                                                        {(c.priority || "low").toUpperCase()}
                                                    </span>
                                                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_STYLES[status] || STATUS_STYLES.open}`}>
                                                        {statusLabel(status)}
                                                    </span>
                                                </div>
                                                <h3 className="font-bold text-gray-900">{c.title}</h3>
                                                <p className="text-sm text-gray-600 mt-1">{c.description}</p>
                                                {c.location && (
                                                    <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                                                        <MapPin className="w-3.5 h-3.5" /> {c.location}
                                                    </p>
                                                )}
                                            </div>

                                            {c.image_url && (
                                                <img
                                                    src={c.image_url}
                                                    alt="Attachment"
                                                    onClick={() => setLightboxImage(c.image_url)}
                                                    className="w-20 h-20 object-cover rounded-lg border border-gray-200 shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
                                                    title="Click to view full size"
                                                />
                                            )}

                                            {status === "open" && !isAccepting && (
                                                <div className="flex gap-2 shrink-0">
                                                    <button
                                                        disabled={actingId === c.id}
                                                        onClick={() => { setAcceptingId(c.id); setInProgressFile(null); }}
                                                        className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold transition-colors disabled:opacity-60"
                                                    >
                                                        Accept
                                                    </button>
                                                    <button
                                                        disabled={actingId === c.id}
                                                        onClick={() => handleStatusUpdate(c.id, "rejected")}
                                                        className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-colors disabled:opacity-60"
                                                    >
                                                        Reject
                                                    </button>
                                                </div>
                                            )}

                                            {status === "in_progress" && !isResolving && (
                                                <button
                                                    disabled={actingId === c.id}
                                                    onClick={() => setResolvingId(c.id)}
                                                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors disabled:opacity-60 shrink-0"
                                                >
                                                    Mark Resolved
                                                </button>
                                            )}
                                        </div>

                                        {isAccepting && (
                                            <div className="mt-4 p-4 bg-orange-50 border border-orange-200 rounded-xl">
                                                <p className="text-sm font-semibold text-orange-800 mb-2 flex items-center gap-2">
                                                    <Camera className="w-4 h-4" /> Upload proof of work in progress (optional)
                                                </p>
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={(e) => setInProgressFile(e.target.files?.[0] || null)}
                                                    className="text-sm text-gray-700 mb-3"
                                                />
                                                <div className="flex flex-wrap gap-2">
                                                    <button
                                                        disabled={actingId === c.id}
                                                        onClick={() => handleConfirmAccept(c.id, false)}
                                                        className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold transition-colors disabled:opacity-50"
                                                    >
                                                        {actingId === c.id ? "Processing..." : inProgressFile ? "Confirm Accept (with Photo)" : "Confirm Accept"}
                                                    </button>
                                                    <button
                                                        disabled={actingId === c.id}
                                                        onClick={() => handleConfirmAccept(c.id, true)}
                                                        className="px-4 py-2 rounded-lg border border-orange-300 text-orange-800 bg-white hover:bg-orange-100 text-sm font-semibold transition-colors disabled:opacity-50"
                                                    >
                                                        Accept without photo
                                                    </button>
                                                    <button
                                                        onClick={() => { setAcceptingId(null); setInProgressFile(null); }}
                                                        className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-colors"
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {isResolving && (
                                            <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                                                <p className="text-sm font-semibold text-emerald-800 mb-2 flex items-center gap-2">
                                                    <Camera className="w-4 h-4" /> Upload proof of resolution
                                                </p>
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={(e) => setResolutionFile(e.target.files?.[0] || null)}
                                                    className="text-sm text-gray-700 mb-3"
                                                />
                                                <div className="flex gap-2">
                                                    <button
                                                        disabled={!resolutionFile || actingId === c.id}
                                                        onClick={() => handleConfirmResolve(c.id)}
                                                        className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors disabled:opacity-50"
                                                    >
                                                        {actingId === c.id ? "Uploading..." : "Confirm Resolved"}
                                                    </button>
                                                    <button
                                                        onClick={() => { setResolvingId(null); setResolutionFile(null); }}
                                                        className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-colors"
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {c.in_progress_image_url && (
                                            <div className="mt-4">
                                                <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-2">
                                                    Work In Progress Proof
                                                </p>
                                                <img
                                                    src={c.in_progress_image_url}
                                                    alt="Work in progress proof"
                                                    onClick={() => setLightboxImage(c.in_progress_image_url)}
                                                    className="w-24 h-24 object-cover rounded-lg border border-gray-200 cursor-pointer hover:opacity-85 transition-opacity"
                                                    title="Click to view full size"
                                                />
                                            </div>
                                        )}

                                        {status === "resolved" && c.resolution_image_url && (
                                            <div className="mt-4">
                                                <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide mb-2">
                                                    Resolution Proof
                                                </p>
                                                <img
                                                    src={c.resolution_image_url}
                                                    alt="Resolution proof"
                                                    onClick={() => setLightboxImage(c.resolution_image_url)}
                                                    className="w-24 h-24 object-cover rounded-lg border border-gray-200 cursor-pointer hover:opacity-85 transition-opacity"
                                                    title="Click to view full size"
                                                />
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </main>

            {lightboxImage && (
                <div
                    onClick={() => setLightboxImage(null)}
                    className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="relative max-w-5xl max-h-[90vh] flex flex-col items-center justify-center"
                    >
                        <button
                            onClick={() => setLightboxImage(null)}
                            className="absolute -top-10 right-0 sm:-right-10 text-white/80 hover:text-white bg-black/50 hover:bg-black/80 rounded-full p-2 transition-colors"
                            title="Close full view (Esc)"
                        >
                            <X className="w-6 h-6" />
                        </button>
                        <img
                            src={lightboxImage}
                            alt="Full size view"
                            className="max-h-[85vh] max-w-[90vw] object-contain rounded-lg shadow-2xl"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}