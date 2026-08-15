import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient.js";

const CATEGORIES = ["Mess/Food", "Hostel", "Academic", "IT/Technical", "Maintenance", "Other"];
const PRIORITIES = ["Low", "Medium", "High"];

const COMMITTEE_MAP = {
  "IT/Technical": "technical_support",
  "Maintenance": "maintenance",
  "Hostel": "maintenance",
  "Mess/Food": "grievance",
  "Academic": "grievance",
  "Other": "grievance",
};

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
    <div>
      <h1 className="text-2xl font-bold text-[#0f1f3d] mb-6">Raise Complaint</h1>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-gray-200 rounded-xl p-6 max-w-xl space-y-5"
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
            rows={3}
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
          className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white font-semibold py-3 rounded-lg transition-colors"
        >
          {submitting ? "Submitting..." : "Submit Complaint"}
        </button>
      </form>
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
