import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient.js";

const CATEGORIES = ["Mess/Food", "Hostel", "Academic", "IT/Technical", "Maintenance", "Other"];
const PRIORITIES = ["Low", "Medium", "High"];

// Category → committee auto-assignment
const COMMITTEE_MAP = {
  "IT/Technical": "technical_support",
  "Maintenance": "maintenance",
  "Hostel": "maintenance",
  "Mess/Food": "grievance",
  "Academic": "grievance",
  "Other": "grievance",
};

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
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [image, setImage] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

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
          category,
          title: title.trim(),
          description: description.trim() || null,
          location: location.trim() || null,
          priority: priority.toLowerCase(),
          image_url,
          assigned_committee: COMMITTEE_MAP[category] || "grievance",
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

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6 items-start">
        {/* ---- Form ---- */}
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-gray-200 rounded-2xl shadow-sm p-8 space-y-6"
        >
          <Field label="Category">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="field-input"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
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

          <Field label="Description">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue in detail..."
              rows={5}
              className="field-input resize-none"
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

        {/* ---- Side panel: live preview + tips ---- */}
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
                {category}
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

function Field({ label, children }) {
  return (
    <div className="grid grid-cols-[110px_1fr] items-start gap-4">
      <label className="text-sm font-medium text-gray-600 pt-2.5">{label}</label>
      {children}
    </div>
  );
}