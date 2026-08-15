import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, Eye, EyeOff } from "lucide-react";
import { supabase } from "../lib/supabaseClient.js";

// Shown to a student instead of the dashboard when must_change_password = true.
export default function SetPassword() {
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const checkStudentStatus = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                navigate("/login/student");
                return;
            }

            const { data, error: dbErr } = await supabase
                .from("students")
                .select("must_change_password")
                .eq("id", user.id)
                .single();

            if (!dbErr && data && data.must_change_password === false) {
                navigate("/student/dashboard");
                return;
            }

            setCheckingAuth(false);
        };
        checkStudentStatus();
    }, [navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (password.length < 6) {
            setError("Password must be at least 6 characters.");
            return;
        }
        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }
        setError("");
        setLoading(true);

        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                setError("Not authenticated.");
                return;
            }

            // Optional: Prevent the user from setting their password to their USN
            const { data: profile } = await supabase
                .from("profiles")
                .select("role")
                .eq("id", user.id)
                .single();

            if (profile?.role === "student") {
                const { data: student } = await supabase
                    .from("students")
                    .select("usn")
                    .eq("id", user.id)
                    .single();
                if (student && password === student.usn) {
                    setError("Your new password cannot be your USN. Please choose a different password.");
                    setLoading(false);
                    return;
                }
            }

            // 1. Update the auth password
            const { error: updateError } = await supabase.auth.updateUser({ password });

            if (updateError) {
                setError(updateError.message);
                setLoading(false);
                return;
            }

            // 2. Clear the must_change_password flag on the user's profile
            const { error: dbErr } = await supabase
                .from("profiles")
                .update({ must_reset_password: false })
                .eq("id", user.id);

            if (dbErr) {
                console.error("Failed to clear must_reset_password flag:", dbErr);
            }

            setSuccess(true);
            setTimeout(() => {
                navigate(profile?.role === 'student' ? "/student/dashboard" : "/admin/dashboard");
            }, 2000);
        } catch (err) {
            console.error("Unexpected error in handleSubmit:", err);
            setError("An unexpected error occurred. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    if (checkingAuth) {
        return (
            <div className="min-h-screen w-full flex items-center justify-center bg-gray-900 text-white">
                Loading...
            </div>
        );
    }

    return (
        <div
            className="min-h-screen w-full flex items-center justify-center px-5 py-10"
            style={{
                backgroundImage:
                    "linear-gradient(180deg, rgba(10,14,33,0.85), rgba(10,14,33,0.85)), url('/kju_bg.jpg')",
                backgroundSize: "cover",
                backgroundPosition: "center",
                backgroundAttachment: "fixed",
            }}
        >
            <div className="bg-white rounded-2xl p-8 shadow-2xl w-full max-w-md mx-auto text-left">
                <div className="flex items-center justify-center gap-3 mb-3">
                    <KeyRound className="w-7 h-7 text-brand-navy" />
                    <h2 className="text-xl font-bold text-gray-800">Set Your Password</h2>
                </div>
                <p className="text-sm text-gray-500 text-center mb-6">
                    This is your first login. Please choose a new password to continue.
                </p>

                <form onSubmit={handleSubmit} className="space-y-5">
                    {error && (
                        <div className="p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm rounded-r">
                            {error}
                        </div>
                    )}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                        <div className="relative">
                            <input
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-4 py-2.5 pr-11 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue text-gray-900"
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((s) => !s)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                tabIndex={-1}
                            >
                                {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                            </button>
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                        <div className="relative">
                            <input
                                type={showConfirmPassword ? "text" : "password"}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="w-full px-4 py-2.5 pr-11 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue text-gray-900"
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword((s) => !s)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                tabIndex={-1}
                            >
                                {showConfirmPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                            </button>
                        </div>
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3 bg-brand-navy text-white font-semibold rounded-lg hover:bg-brand-navy/90 transition-colors disabled:opacity-60"
                    >
                        {loading ? "Saving..." : "Continue"}
                    </button>
                </form>
            </div>
        </div>
    );
}
