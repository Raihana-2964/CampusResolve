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
    Mail 
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";

const COMMITTEE_INFO = {
    technical_support: {
        label: "Technical Support Committee",
        icon: Laptop,
        description: "Handle IT infrastructure, network issues, portal problems, and classroom tech equipment.",
        badgeColor: "bg-blue-100 text-blue-800 border-blue-200",
        accentColor: "from-blue-600 to-indigo-700",
    },
    maintenance: {
        label: "Maintenance Committee",
        icon: Wrench,
        description: "Oversee campus physical facilities, electricity, plumbing, cleanliness, and infrastructure repairs.",
        badgeColor: "bg-amber-100 text-amber-800 border-amber-200",
        accentColor: "from-amber-600 to-orange-700",
    },
    grievance: {
        label: "Grievance Committee",
        icon: Scale,
        description: "Review academic grievances, administrative issues, student welfare, and disciplinary matters.",
        badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200",
        accentColor: "from-emerald-600 to-teal-700",
    },
};

export default function CommitteeDashboard() {
    const [committee, setCommittee] = useState(null);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("all");
    const navigate = useNavigate();

    useEffect(() => {
        const loadCommitteeData = async () => {
            try {
                const { data: { user }, error: userError } = await supabase.auth.getUser();
                if (userError || !user) {
                    navigate("/login/committee");
                    return;
                }

                // Fetch committee details
                const { data: committeeData, error: commError } = await supabase
                    .from("committees")
                    .select("*")
                    .eq("id", user.id)
                    .single();

                if (commError) {
                    console.error("Error loading committee details:", commError);
                }

                // Fetch user profile for full_name
                const { data: profileData } = await supabase
                    .from("profiles")
                    .select("full_name, role")
                    .eq("id", user.id)
                    .single();

                setCommittee(committeeData || null);
                setProfile(profileData || null);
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

    const commKey = committee?.committee_name || "";
    const info = COMMITTEE_INFO[commKey] || {
        label: commKey ? commKey.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) + " Committee" : "Committee Dashboard",
        icon: ShieldCheck,
        description: "Review and resolve complaints assigned to your committee.",
        badgeColor: "bg-gray-100 text-gray-800 border-gray-200",
        accentColor: "from-brand-navy to-brand-blue",
    };
    const IconComponent = info.icon;

    const stats = [
        { label: "Total Assigned", value: 0, icon: Inbox, color: "text-blue-600", bg: "bg-blue-50" },
        { label: "Pending Review", value: 0, icon: Clock, color: "text-amber-600", bg: "bg-amber-50" },
        { label: "In Progress", value: 0, icon: AlertCircle, color: "text-indigo-600", bg: "bg-indigo-50" },
        { label: "Resolved", value: 0, icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50" },
    ];

    return (
        <div className="min-h-screen bg-[#f4f7fe]">
            {/* Navigation Header */}
            <header className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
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
                                {profile?.full_name || committee?.email?.split("@")[0] || "Committee Member"}
                            </span>
                            <span className="text-xs text-gray-500">
                                {committee?.designation || info.label}
                            </span>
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

            {/* Main Content Area */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Hero Banner with Committee Identification */}
                <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-200 mb-8 relative overflow-hidden">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                        <div className="space-y-2 max-w-2xl">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border ${info.badgeColor}">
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

                        {/* Committee Member Details Card */}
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
                                <span className="truncate">{committee?.email || "No email"}</span>
                            </div>
                            {committee?.designation && (
                                <div className="flex items-center gap-2 text-gray-700">
                                    <ShieldCheck className="w-4 h-4 text-gray-400 shrink-0" />
                                    <span>{committee.designation}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    {stats.map(({ label, value, icon: StatIcon, color, bg }) => (
                        <div
                            key={label}
                            className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm flex items-center justify-between"
                        >
                            <div>
                                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</p>
                                <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
                            </div>
                            <div className={`w-11 h-11 rounded-xl ${bg} flex items-center justify-center`}>
                                <StatIcon className={`w-5 h-5 ${color}`} />
                            </div>
                        </div>
                    ))}
                </div>

                {/* Complaints Section */}
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                    <div className="p-6 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h2 className="text-lg font-bold text-brand-navy">Assigned Complaints</h2>
                            <p className="text-xs text-gray-500 mt-0.5">
                                Review, investigate, and update status of student complaints
                            </p>
                        </div>

                        {/* Tabs */}
                        <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg text-xs font-medium text-gray-600">
                            {["all", "pending", "in_progress", "resolved"].map((tab) => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    className={`px-3 py-1.5 rounded-md capitalize transition-all ${
                                        activeTab === tab
                                            ? "bg-white text-brand-navy shadow-sm font-semibold"
                                            : "hover:text-gray-900"
                                    }`}
                                >
                                    {tab.replace("_", " ")}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Placeholder Complaint List / Empty State */}
                    <div className="p-12 text-center">
                        <div className="w-16 h-16 bg-blue-50 text-brand-blue rounded-2xl flex items-center justify-center mx-auto mb-4 border border-blue-100">
                            <Inbox className="w-8 h-8" />
                        </div>
                        <h3 className="text-base font-semibold text-gray-900 mb-1">
                            No Complaints Found
                        </h3>
                        <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
                            There are currently no complaints assigned to the{" "}
                            <span className="font-medium text-gray-700">{info.label}</span>. 
                            New student submissions will automatically appear here for review.
                        </p>
                        <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-50 rounded-lg border border-gray-200 text-xs text-gray-600">
                            <Clock className="w-4 h-4 text-gray-400" />
                            <span>Live complaint routing will populate this list in real time</span>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
