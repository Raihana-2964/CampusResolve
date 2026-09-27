import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, MoreHorizontal, Users } from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";

const PRIORITIES = ["Low", "Medium", "High"];

const PRIORITY_STYLES = {
  Low: "bg-gray-100 text-gray-600",
  Medium: "bg-amber-100 text-amber-700",
  High: "bg-red-100 text-red-700",
};

const TIPS = [
  "Be specific in the title — “Fan not working in Room 214” beats “Room issue”.",
  "Add the exact location so the right team can find you faster.",
  "Attach a photo when possible — it often speeds up resolution.",
  "Mark High priority only for urgent, safety-related issues.",
];

export default function RaiseComplaint() {
  const [committees, setCommittees] = useState([]);
  const [selectedCommitteeId, setSelectedCommitteeId] = useState("");
  const [loadingCommittees, setLoadingCommittees] = useState(true);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [image, setImage] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    const loadCommittees = async () => {
      setLoadingCommittees(true);
      const { data, error: fetchError } = await supabase
        .from("committees")
        .select("id, name, role_key, email, description, is_active")
        .eq("is_active", true)
        .order("name", { ascending: true });

      if (cancelled) return;

      if (fetchError) {
        console.error("Error fetching committees:", fetchError);
      } else if (data && data.length > 0) {
        setCommittees(data);
        setSelectedCommitteeId(String(data[0].id));
      }
      setLoadingCommittees(false);
    };

    loadCommittees();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedCommittee =
    committees.find((c) => String(c.id) === String(selectedCommitteeId)) || committees[0] || null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Please enter a title for your complaint.");
      return;
    }

    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/login/student");
        return;
      }

      let image_url = null;
      if (image) {
        const fileExt = image.name.split(".").pop();
        const filePath = `${user.id}/${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from("complaint-images")
          .upload(filePath, image);

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from("complaint-images")
          .getPublicUrl(filePath);
        image_url = publicUrlData.publicUrl;
      }

      const { data: newComplaint, error: insertError } = await supabase
        .from("complaints")
        .insert({
          student_id: user.id,
          category: selectedCommittee?.name || "General",
          title: title.trim(),
          description: description.trim() || null,
          location: location.trim() || null,
          priority: priority.toLowerCase(),
          image_url,
          assigned_committee: selectedCommittee?.role_key || "grievance",
        })
        .select("complaint_code")
        .single();

      if (insertError) throw insertError;

      navigate("/student/complaint-submitted", {
        state: { complaintCode: newComplaint.complaint_code },
      });
    } catch (err) {
      console.error(err);
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Raise Complaint</h1>
        <p className="text-sm text-gray-500 mt-1">Tell us what's wrong and we'll route it to the right team</p>
      </div>

      <div className="grid grid-cols-2 gap-6 items-start">
        {/* ---- Form ---- */}
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-gray-200 rounded-2xl shadow-sm p-8 flex flex-col gap-6 h-full"
        >
          <Field label="Category">
            <select
              value={selectedCommitteeId}
              onChange={(e) => setSelectedCommitteeId(e.target.value)}
              className="field-input"
              disabled={loadingCommittees}
            >
              {loadingCommittees ? (
                <option value="">Loading committees...</option>
              ) : committees.length === 0 ? (
                <option value="">No active committees</option>
              ) : (
                committees.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))
              )}
            </select>
          </Field>

          <Field label="Title">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Food quality is very bad today"
              className="field-input"
            />
          </Field>

          <Field label="Description" className="flex-1 items-stretch">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue in detail..."
              className="field-input resize-none h-full min-h-[120px]"
            />
          </Field>

          <Field label="Location">
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Main Building > Mess Hall"
              className="field-input"
            />
          </Field>

          <Field label="Priority">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="field-input"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </Field>

          <Field label="Upload Image">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImage(e.target.files?.[0] || null)}
              className="text-sm text-gray-600"
            />
          </Field>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white font-semibold py-3.5 rounded-lg transition-colors shadow-sm"
          >
            {submitting ? "Submitting..." : "Submit Complaint"}
          </button>
        </form>

        {/* ---- Side panel: live preview + committee + tips ---- */}
        <div className="space-y-5">
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">
              Preview
            </p>
            <p className="text-base font-semibold text-brand-navy break-words leading-snug">
              {title.trim() || "Your complaint title will appear here"}
            </p>
            <div className="flex flex-wrap gap-2 mt-4">
              <span className="text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-600 font-medium border border-blue-100">
                {selectedCommittee?.name || "Category"}
              </span>
              <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${PRIORITY_STYLES[priority]}`}>
                {priority} priority
              </span>
            </div>
            {location.trim() && (
              <p className="text-sm text-gray-500 mt-4">📍 {location.trim()}</p>
            )}
            {image && (
              <p className="text-sm text-gray-500 mt-2">📎 {image.name}</p>
            )}
          </div>

          <CommitteeCard committee={selectedCommittee} />

          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">
              Tips for a faster resolution
            </p>
            <ul className="space-y-3">
              {TIPS.map((tip, i) => (
                <li key={i} className="text-sm text-gray-600 leading-relaxed flex gap-2.5">
                  <span className="text-brand-blue">•</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function CommitteeCard({ committee }) {
  const initials = (committee?.name || "?")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
          Committee profile
        </p>
        <button
          type="button"
          aria-label="More options"
          className="text-gray-400 hover:text-gray-600"
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-3 mb-3">
        <div className="w-9 h-9 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-semibold text-sm shrink-0">
          {initials || <Users className="w-4 h-4" />}
        </div>
        <p className="text-sm font-semibold text-brand-navy">{committee?.name || "—"}</p>
      </div>

      <p className="text-sm text-gray-600 leading-relaxed mb-4 min-h-[40px]">
        {committee?.description || "\u00A0"}
      </p>

      <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
        <Mail className="w-4 h-4 text-gray-400 shrink-0" />
        <span className="text-sm text-blue-600">{committee?.email || "—"}</span>
      </div>
    </div>
  );
}

function Field({ label, children, className = "" }) {
  return (
    <div className={`grid grid-cols-[110px_1fr] items-start gap-4 ${className}`}>
      <label className="text-sm font-medium text-gray-600 pt-2.5">{label}</label>
      {children}
    </div>
  );
}
