import { useEffect, useState } from "react";
import { Star, MessageSquareText, CheckCircle2, Inbox } from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";

export default function Feedback() {
    const [complaints, setComplaints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [drafts, setDrafts] = useState({});
    const [submittingId, setSubmittingId] = useState(null);

    useEffect(() => {
        const load = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) return;

                const { data, error: fetchError } = await supabase
                    .from("complaints")
                    .select("*")
                    .eq("student_id", user.id)
                    .eq("status", "resolved")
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

    const setDraft = (id, patch) => {
        setDrafts((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
    };

    const handleSubmit = async (complaint) => {
        const draft = drafts[complaint.id];
        if (!draft?.rating) return;

        setSubmittingId(complaint.id);
        try {
            const { error: updateError } = await supabase
                .from("complaints")
                .update({
                    rating: draft.rating,
                    feedback_text: draft.text?.trim() || null,
                    feedback_submitted_at: new Date().toISOString(),
                })
                .eq("id", complaint.id);

            if (updateError) throw updateError;

            setComplaints((prev) =>
                prev.map((c) =>
                    c.id === complaint.id
                        ? { ...c, rating: draft.rating, feedback_text: draft.text?.trim() || null, feedback_submitted_at: new Date().toISOString() }
                        : c
                )
            );
        } catch (err) {
            console.error(err);
            setError("Couldn't submit your feedback. Please try again.");
        } finally {
            setSubmittingId(null);
        }
    };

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

    const pending = complaints.filter((c) => !c.feedback_submitted_at);
    const given = complaints.filter((c) => c.feedback_submitted_at);

    return (
        <div className="max-w-5xl mx-auto">
            <div className="mb-6">
                <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Feedback</h1>
                <p className="text-sm text-gray-500 mt-1">Rate how your resolved complaints were handled</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
                <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Resolved</p>
                    <p className="text-2xl font-bold mt-1 text-brand-navy">{complaints.length}</p>
                </div>
                <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Awaiting Feedback</p>
                    <p className="text-2xl font-bold mt-1 text-amber-600">{pending.length}</p>
                </div>
                <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Feedback Given</p>
                    <p className="text-2xl font-bold mt-1 text-emerald-600">{given.length}</p>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-600 mb-6">
                    {error}
                </div>
            )}

            {complaints.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-2xl shadow-sm py-20 text-center">
                    <div className="w-16 h-16 bg-blue-50 text-brand-blue rounded-2xl flex items-center justify-center mx-auto mb-4 border border-blue-100">
                        <Inbox className="w-8 h-8" />
                    </div>
                    <h3 className="text-base font-semibold text-gray-800 mb-1">Nothing to review yet</h3>
                    <p className="text-sm text-gray-500 max-w-sm mx-auto">
                        Once a complaint you've raised is marked resolved, you'll be able to rate it here.
                    </p>
                </div>
            ) : (
                <div className="space-y-5">
                    {pending.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {pending.map((c) => {
                                const draft = drafts[c.id] || {};
                                return (
                                    <div key={c.id} className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 flex flex-col">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="text-xs font-mono text-gray-400">{c.complaint_code}</span>
                                        </div>
                                        <p className="font-semibold text-gray-900 mb-4">{c.title}</p>

                                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                                            How satisfied are you with this resolution?
                                        </p>
                                        <div className="flex items-center gap-1.5 mb-4">
                                            {[1, 2, 3, 4, 5].map((n) => (
                                                <button
                                                    key={n}
                                                    type="button"
                                                    onClick={() => setDraft(c.id, { rating: n })}
                                                    className="p-0.5 transition-transform hover:scale-110"
                                                    aria-label={`${n} star`}
                                                >
                                                    <Star
                                                        className={`w-7 h-7 ${(draft.rating || 0) >= n ? "fill-amber-400 text-amber-400" : "text-gray-300"}`}
                                                    />
                                                </button>
                                            ))}
                                        </div>

                                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
                                            <MessageSquareText className="w-3.5 h-3.5" />
                                            Your Feedback (Optional)
                                        </label>
                                        <textarea
                                            value={draft.text || ""}
                                            onChange={(e) => setDraft(c.id, { text: e.target.value })}
                                            placeholder="Tell us more about your experience..."
                                            rows={3}
                                            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 outline-none focus:ring-2 focus:ring-brand-blue resize-none mb-4"
                                        />

                                        <button
                                            onClick={() => handleSubmit(c)}
                                            disabled={!draft.rating || submittingId === c.id}
                                            className="mt-auto w-full bg-brand-navy hover:bg-brand-navy/90 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition-colors text-sm"
                                        >
                                            {submittingId === c.id ? "Submitting..." : "Submit Feedback"}
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {given.length > 0 && (
                        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
                            <div className="px-6 pt-5 pb-4 border-b border-gray-100">
                                <p className="text-sm font-semibold text-gray-700">Feedback you've already given</p>
                            </div>
                            <div className="divide-y divide-gray-100">
                                {given.map((c) => (
                                    <div key={c.id} className="px-6 py-5 flex items-start gap-4">
                                        <div className="w-11 h-11 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0">
                                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="text-xs font-mono text-gray-400">{c.complaint_code}</span>
                                                <div className="flex items-center gap-0.5">
                                                    {[1, 2, 3, 4, 5].map((n) => (
                                                        <Star
                                                            key={n}
                                                            className={`w-3.5 h-3.5 ${c.rating >= n ? "fill-amber-400 text-amber-400" : "text-gray-300"}`}
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                            <p className="font-semibold text-gray-900 truncate mb-1">{c.title}</p>
                                            {c.feedback_text && (
                                                <p className="text-sm text-gray-600 leading-relaxed">{c.feedback_text}</p>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}