import { useEffect, useState } from "react";
import { CheckCircle2, Clock, XCircle, Bell, Inbox, Sparkles, X } from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";

const TYPE_STYLES = {
    resolved: {
        icon: CheckCircle2,
        iconBg: "bg-emerald-100",
        iconColor: "text-emerald-600",
        dotColor: "bg-emerald-500",
        badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    in_progress: {
        icon: Clock,
        iconBg: "bg-amber-100",
        iconColor: "text-amber-600",
        dotColor: "bg-amber-500",
        badge: "bg-amber-50 text-amber-700 border-amber-200",
    },
    rejected: {
        icon: XCircle,
        iconBg: "bg-red-100",
        iconColor: "text-red-600",
        dotColor: "bg-red-500",
        badge: "bg-red-50 text-red-700 border-red-200",
    },
    default: {
        icon: Bell,
        iconBg: "bg-blue-100",
        iconColor: "text-blue-600",
        dotColor: "bg-blue-500",
        badge: "bg-blue-50 text-blue-700 border-blue-200",
    },
};

function getNotificationType(message) {
    if (!message) return "default";
    const lower = message.toLowerCase();
    if (lower.includes("resolved")) return "resolved";
    if (lower.includes("progress")) return "in_progress";
    if (lower.includes("reject")) return "rejected";
    return "default";
}

function getTypeLabel(type) {
    return { resolved: "Resolved", in_progress: "In Progress", rejected: "Rejected", default: "Update" }[type];
}

function formatRelativeTime(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function getDateGroup(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfWeek.getDate() - 7);

    if (date >= startOfToday) return "Today";
    if (date >= startOfYesterday) return "Yesterday";
    if (date >= startOfWeek) return "This Week";
    return "Earlier";
}

export default function Notifications() {
    const [notifications, setNotifications] = useState([]);
    const [complaintsMap, setComplaintsMap] = useState({});
    const [lightboxImage, setLightboxImage] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeFilter, setActiveFilter] = useState("all");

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
        const load = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) return;

                const { data, error: fetchError } = await supabase
                    .from("notifications")
                    .select("*")
                    .eq("student_id", user.id)
                    .order("created_at", { ascending: false });

                if (fetchError) throw fetchError;
                setNotifications(data || []);

                const complaintIds = [...new Set((data || []).map((n) => n.complaint_id).filter(Boolean))];
                if (complaintIds.length > 0) {
                    const { data: complaintsData, error: cError } = await supabase
                        .from("complaints")
                        .select("id, in_progress_image_url, resolution_image_url, image_url")
                        .in("id", complaintIds);

                    if (!cError && complaintsData) {
                        const map = {};
                        complaintsData.forEach((c) => {
                            map[c.id] = c;
                        });
                        setComplaintsMap(map);
                    }
                }
            } catch (err) {
                console.error(err);
                setError("Couldn't load notifications. Please try again.");
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const markAsRead = async (id) => {
        setNotifications((prev) =>
            prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
        );
        await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    };

    const markAllAsRead = async () => {
        const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id);
        if (unreadIds.length === 0) return;

        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
        await supabase.from("notifications").update({ is_read: true }).in("id", unreadIds);
    };

    const unreadCount = notifications.filter((n) => !n.is_read).length;
    const resolvedCount = notifications.filter((n) => getNotificationType(n.message) === "resolved").length;
    const inProgressCount = notifications.filter((n) => getNotificationType(n.message) === "in_progress").length;

    const filtered = notifications.filter((n) => {
        if (activeFilter === "all") return true;
        if (activeFilter === "unread") return !n.is_read;
        return getNotificationType(n.message) === activeFilter;
    });

    const grouped = filtered.reduce((acc, n) => {
        const group = getDateGroup(n.created_at);
        if (!acc[group]) acc[group] = [];
        acc[group].push(n);
        return acc;
    }, {});
    const groupOrder = ["Today", "Yesterday", "This Week", "Earlier"];

    if (loading) {
        return (
            <div className="max-w-5xl mx-auto">
                <div className="flex items-center justify-center py-24">
                    <div className="flex flex-col items-center gap-3">
                        <div className="w-8 h-8 border-4 border-brand-blue border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-sm text-gray-500 font-medium">Loading notifications...</p>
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

    const filters = [
        { key: "all", label: "All" },
        { key: "unread", label: "Unread" },
        { key: "resolved", label: "Resolved" },
        { key: "in_progress", label: "In Progress" },
        { key: "rejected", label: "Rejected" },
    ];

    return (
        <div className="max-w-5xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Notifications</h1>
                    <p className="text-sm text-gray-500 mt-1">Stay updated on your complaint status</p>
                </div>
                {unreadCount > 0 && (
                    <button
                        onClick={markAllAsRead}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-200 text-sm font-semibold text-brand-navy hover:bg-gray-50 transition-colors shadow-sm self-start sm:self-auto"
                    >
                        <Sparkles className="w-4 h-4 text-brand-blue" />
                        Mark all as read
                    </button>
                )}
            </div>

            {/* Stat cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total</p>
                    <p className="text-2xl font-bold mt-1 text-brand-navy">{notifications.length}</p>
                </div>
                <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Unread</p>
                    <p className="text-2xl font-bold mt-1 text-brand-blue">{unreadCount}</p>
                </div>
                <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Resolved</p>
                    <p className="text-2xl font-bold mt-1 text-emerald-600">{resolvedCount}</p>
                </div>
                <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">In Progress</p>
                    <p className="text-2xl font-bold mt-1 text-amber-600">{inProgressCount}</p>
                </div>
            </div>

            {/* Main card */}
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
                {/* Filter tabs */}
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
                        </button>
                    ))}
                </div>

                {filtered.length === 0 ? (
                    <div className="py-20 text-center">
                        <div className="w-16 h-16 bg-blue-50 text-brand-blue rounded-2xl flex items-center justify-center mx-auto mb-4 border border-blue-100">
                            <Inbox className="w-8 h-8" />
                        </div>
                        <h3 className="text-base font-semibold text-gray-800 mb-1">Nothing here</h3>
                        <p className="text-sm text-gray-500 max-w-sm mx-auto">
                            {activeFilter === "all"
                                ? "You'll see updates here as soon as there's activity on your complaints."
                                : "No notifications match this filter right now."}
                        </p>
                    </div>
                ) : (
                    <div>
                        {groupOrder
                            .filter((group) => grouped[group]?.length)
                            .map((group) => (
                                <div key={group}>
                                    <div className="px-6 py-2.5 bg-gray-50 border-b border-gray-100">
                                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                                            {group}
                                        </p>
                                    </div>
                                    <div className="divide-y divide-gray-100">
                                        {grouped[group].map((n) => {
                                            const type = getNotificationType(n.message);
                                            const style = TYPE_STYLES[type];
                                            const Icon = style.icon;
                                            const complaint = complaintsMap[n.complaint_id];
                                            const displayImage = n.image_url ||
                                                (type === "in_progress" ? complaint?.in_progress_image_url : null) ||
                                                (type === "resolved" ? complaint?.resolution_image_url : null);
                                            return (
                                                <div
                                                    key={n.id}
                                                    onClick={() => markAsRead(n.id)}
                                                    className={`w-full flex items-start gap-4 text-left px-6 py-5 transition-colors hover:bg-gray-50 relative cursor-pointer ${n.is_read ? "opacity-60" : ""
                                                        }`}
                                                >
                                                    {!n.is_read && (
                                                        <span className="absolute left-2 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-brand-blue"></span>
                                                    )}
                                                    <div className={`w-11 h-11 rounded-xl ${style.iconBg} flex items-center justify-center shrink-0`}>
                                                        <Icon className={`w-5 h-5 ${style.iconColor}`} />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${style.badge}`}>
                                                                {getTypeLabel(type)}
                                                            </span>
                                                        </div>
                                                        <p className={`text-sm leading-relaxed ${n.is_read ? "text-gray-600" : "text-gray-900 font-medium"}`}>
                                                            {n.message}
                                                        </p>
                                                        {displayImage && (
                                                            <div className="mt-2.5">
                                                                <img
                                                                    src={displayImage}
                                                                    alt="Proof attachment"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setLightboxImage(displayImage);
                                                                    }}
                                                                    className="w-24 h-24 object-cover rounded-lg border border-gray-200 shadow-sm hover:opacity-85 transition-opacity cursor-pointer"
                                                                    title="Click to view full size"
                                                                />
                                                            </div>
                                                        )}
                                                        <p className="text-xs text-gray-400 mt-1.5">
                                                            {formatRelativeTime(n.created_at)}
                                                        </p>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                    </div>
                )}
            </div>

            {/* Lightbox Modal */}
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