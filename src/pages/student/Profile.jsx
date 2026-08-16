import { useEffect, useState } from "react";
import { User, Mail, Hash, Building2, GraduationCap, Save, CheckCircle2 } from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";

const DEPARTMENTS = ["CS", "ME", "EC", "EEE", "Civil", "Other"];

export default function Profile() {
    const [student, setStudent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [saved, setSaved] = useState(false);

    const [fullName, setFullName] = useState("");
    const [department, setDepartment] = useState("");
    const [semester, setSemester] = useState("");

    useEffect(() => {
        const load = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) return;

                const { data, error: fetchError } = await supabase
                    .from("students")
                    .select("*")
                    .eq("id", user.id)
                    .single();

                if (fetchError) throw fetchError;

                setStudent(data);
                setFullName(data.name || "");
                setDepartment(data.department || "");
                setSemester(data.semester || "");
            } catch (err) {
                console.error(err);
                setError("Couldn't load your profile. Please try again.");
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError("");
        setSaved(false);

        try {
            const { error: updateError } = await supabase
                .from("students")
                .update({
                    name: fullName.trim(),
                    department,
                    semester,
                })
                .eq("id", student.id)
                .select();

            if (updateError) throw updateError;

            setStudent((prev) => ({ ...prev, name: fullName.trim(), department, semester }));
            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
        } catch (err) {
            console.error(err);
            setError("Couldn't save your changes. Please try again.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="w-full">
                <div className="flex items-center justify-center py-24">
                    <div className="flex flex-col items-center gap-3">
                        <div className="w-8 h-8 border-4 border-brand-blue border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-sm text-gray-500 font-medium">Loading your profile...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full">
            <div className="mb-6">
                <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Profile</h1>
                <p className="text-sm text-gray-500 mt-1">View and update your personal details</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start w-full">
                {/* ---- Editable form ---- */}
                <form
                    onSubmit={handleSave}
                    className="bg-white border border-gray-200 rounded-2xl shadow-sm p-8 space-y-6 w-full"
                >
                    <Field label="Full Name">
                        <input
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className="field-input"
                            placeholder="Your full name"
                            required
                        />
                    </Field>

                    <Field label="Department">
                        <select
                            value={department}
                            onChange={(e) => setDepartment(e.target.value)}
                            className="field-input"
                        >
                            <option value="">Select department</option>
                            {DEPARTMENTS.map((d) => (
                                <option key={d} value={d}>{d}</option>
                            ))}
                        </select>
                    </Field>

                    <Field label="Semester">
                        <input
                            type="text"
                            value={semester}
                            onChange={(e) => setSemester(e.target.value)}
                            className="field-input"
                            placeholder="e.g. 5"
                        />
                    </Field>

                    <Field label="USN">
                        <input
                            type="text"
                            value={student?.usn || ""}
                            disabled
                            className="field-input bg-gray-50 text-gray-500 cursor-not-allowed"
                        />
                    </Field>

                    <Field label="Email">
                        <input
                            type="email"
                            value={student?.email || ""}
                            disabled
                            className="field-input bg-gray-50 text-gray-500 cursor-not-allowed"
                        />
                    </Field>

                    {error && <p className="text-sm text-red-600">{error}</p>}
                    {saved && (
                        <p className="text-sm text-emerald-600 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4" /> Profile updated successfully.
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white font-semibold py-3.5 rounded-lg transition-colors shadow-sm"
                    >
                        <Save className="w-4 h-4" />
                        {saving ? "Saving..." : "Save Changes"}
                    </button>
                </form>

                {/* ---- Side summary card ---- */}
                <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 w-full">
                    <div className="flex items-center gap-4 mb-6">
                        <div className="w-16 h-16 rounded-full bg-brand-navy text-white flex items-center justify-center text-2xl font-bold shrink-0">
                            {fullName ? fullName[0].toUpperCase() : <User className="w-7 h-7" />}
                        </div>
                        <div className="min-w-0">
                            <p className="font-semibold text-brand-navy truncate">{fullName || "Student"}</p>
                            <p className="text-sm text-gray-500 truncate">{student?.usn}</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <SummaryRow icon={Hash} label="USN" value={student?.usn || "—"} />
                        <SummaryRow icon={Mail} label="Email" value={student?.email || "—"} />
                        <SummaryRow icon={Building2} label="Department" value={department || "—"} />
                        <SummaryRow icon={GraduationCap} label="Semester" value={semester || "—"} />
                    </div>
                </div>
            </div>
        </div>
    );
}

function Field({ label, children }) {
    return (
        <div className="grid grid-cols-[130px_1fr] items-start gap-4">
            <label className="text-sm font-medium text-gray-600 pt-2.5">{label}</label>
            {children}
        </div>
    );
}

function SummaryRow({ icon: Icon, label, value }) {
    return (
        <div className="flex items-start gap-3">
            <Icon className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
            <div className="min-w-0">
                <p className="text-[11px] text-gray-400 uppercase tracking-wide">{label}</p>
                <p className="text-sm text-gray-700 font-medium truncate">{value}</p>
            </div>
        </div>
    );
}