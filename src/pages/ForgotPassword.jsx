import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { KeyRound, ArrowLeft } from "lucide-react";
import { supabase } from "../lib/supabaseClient.js";

export default function ForgotPassword() {
    const { role } = useParams();
    const [email, setEmail] = useState("");
    const [sent, setSent] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!email.trim()) return;

        setLoading(true);
        await supabase.auth.resetPasswordForEmail(email.trim(), {
            redirectTo: `${window.location.origin}/reset-password`,
        });
        setLoading(false);
        setSent(true); // Show generic success either way — don't reveal if the email exists
    };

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
                <div className="flex items-center justify-center gap-3 mb-6">
                    <KeyRound className="w-7 h-7 text-brand-navy" />
                    <h2 className="text-xl font-bold text-gray-800">Reset Password</h2>
                </div>

                {sent ? (
                    <p className="text-sm text-gray-600 text-center">
                        If an account exists for that email, a reset link has been sent.
                    </p>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter your email"
                                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue text-gray-900"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 bg-brand-navy text-white font-semibold rounded-lg hover:bg-brand-navy/90 transition-colors disabled:opacity-60"
                        >
                            {loading ? "Sending..." : "Send Reset Link"}
                        </button>
                    </form>
                )}

                <div className="mt-6 text-center">
                    <Link to={`/login/${role}`} className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900 font-medium transition-colors">
                        <ArrowLeft className="w-4 h-4" /> Back to login
                    </Link>
                </div>
            </div>
        </div>
    );
}