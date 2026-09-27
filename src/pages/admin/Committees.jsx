import { useEffect, useState } from "react";
import {
  Building2,
  Plus,
  Mail,
  ShieldCheck,
  XCircle,
  CheckCircle2,
  Laptop,
  Wrench,
  Scale,
  X,
  AlertTriangle,
  RefreshCw,
  Key,
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";

const ICON_MAP = {
  laptop: Laptop,
  wrench: Wrench,
  scale: Scale,
  building: Building2,
};

function getCommitteeIcon(iconKey) {
  const IconComponent = ICON_MAP[iconKey] || Building2;
  return IconComponent;
}

export default function Committees() {
  const [committees, setCommittees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Add Committee modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [description, setDescription] = useState("");
  const [iconKey, setIconKey] = useState("building");

  useEffect(() => {
    loadCommittees();
  }, []);

  const loadCommittees = async () => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from("committees")
        .select("*")
        .order("name", { ascending: true });

      if (fetchError) {
        throw fetchError;
      }

      setCommittees(data || []);
    } catch (err) {
      console.error("Error loading committees:", err);
      setError(err.message || "Failed to load committees from database.");
      setCommittees([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCommittee = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (!name.trim()) {
      setFormError("Committee name is required.");
      return;
    }
    if (!email.trim()) {
      setFormError("Login email is required.");
      return;
    }
    if (!password || password.length < 6) {
      setFormError("Password must be at least 6 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke(
        "admin-create-committee",
        {
          body: {
            name: name.trim(),
            description: description.trim() || null,
            email: email.trim(),
            password,
            icon_key: iconKey,
          },
        }
      );

      if (invokeError) {
        let errMsg = invokeError.message;
        try {
          if (invokeError.context && typeof invokeError.context.json === "function") {
            const errBody = await invokeError.context.json();
            if (errBody?.error) errMsg = errBody.error;
          }
        } catch (_) {}
        throw new Error(errMsg);
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      setFormSuccess(
        "Committee created — they can now log in with the email and password you set."
      );
      setName("");
      setEmail("");
      setPassword("");
      setDescription("");
      setIconKey("building");

      // Reload committees list
      await loadCommittees();

      setTimeout(() => {
        setShowAddModal(false);
        setFormSuccess("");
      }, 2000);
    } catch (err) {
      console.error("Error creating committee:", err);
      setFormError(err.message || "Failed to create committee.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-brand-navy tracking-tight">Committees</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage complaint handling committees and their responsibilities
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadCommittees}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 shadow-sm transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            onClick={() => {
              setFormError("");
              setFormSuccess("");
              setShowAddModal(true);
            }}
            className="inline-flex items-center justify-center gap-2 bg-brand-blue hover:bg-blue-700 text-white font-medium text-sm px-4 py-2 rounded-xl shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            Add Committee
          </button>
        </div>
      </div>

      {/* ---- Explicit Error State UI ---- */}
      {error && (
        <div className="mb-6 p-5 bg-red-50 text-red-800 rounded-2xl border border-red-200 shadow-sm">
          <div className="flex items-start gap-3">
            <XCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-red-900 text-base">
                Something went wrong loading committees:
              </h3>
              <p className="text-sm font-mono mt-1 text-red-700 bg-red-100/60 p-2.5 rounded-lg border border-red-200/60">
                {error}
              </p>
              {error.includes("schema cache") && (
                <p className="text-xs text-red-600 mt-2">
                  Tip: The <code className="font-bold">committees</code> table may need to be created or PostgREST schema cache reloaded.
                </p>
              )}
              <button
                onClick={loadCommittees}
                className="mt-3 text-xs font-semibold px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Try Again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---- Explicit Loading State UI ---- */}
      {loading && !error && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12 text-center">
          <div className="w-10 h-10 border-4 border-brand-blue/20 border-t-brand-blue rounded-full animate-spin mx-auto mb-4" />
          <p className="text-base font-semibold text-brand-navy">Loading committees…</p>
          <p className="text-xs text-gray-400 mt-1">Fetching data from the committees table</p>
        </div>
      )}

      {/* ---- Content Cards Grid ---- */}
      {!loading && !error && (
        <>
          {committees.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12 text-center">
              <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-brand-navy">No Committees Found</h3>
              <p className="text-sm text-gray-500 max-w-md mx-auto mt-1 mb-5">
                No active committee records were found in the database. You can add the first committee using the button below.
              </p>
              <button
                onClick={() => {
                  setFormError("");
                  setFormSuccess("");
                  setShowAddModal(true);
                }}
                className="inline-flex items-center gap-2 bg-brand-blue hover:bg-blue-700 text-white font-medium text-sm px-4 py-2 rounded-xl transition-all"
              >
                <Plus className="w-4 h-4" /> Add Committee
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {committees.map((comm) => {
                const Icon = getCommitteeIcon(comm.icon_key);
                return (
                  <div
                    key={comm.id}
                    className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 flex flex-col justify-between hover:shadow-md transition-shadow"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className="w-11 h-11 rounded-xl bg-blue-50 text-brand-blue flex items-center justify-center font-bold">
                          <Icon className="w-6 h-6" />
                        </div>
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-medium border ${
                            comm.is_active !== false
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-gray-100 text-gray-500 border-gray-200"
                          }`}
                        >
                          {comm.is_active !== false ? "Active" : "Inactive"}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-brand-navy mb-1">{comm.name}</h3>
                      <p className="text-xs font-mono text-gray-400 mb-3">Role: {comm.role_key}</p>

                      <p className="text-sm text-gray-600 line-clamp-3 mb-4 leading-relaxed">
                        {comm.description || "No description provided."}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-gray-100 text-xs text-gray-500 flex items-center gap-2">
                      <Mail className="w-4 h-4 text-gray-400 shrink-0" />
                      <span className="truncate">{comm.email || "No contact email listed"}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ---- Unified Add Committee Modal ---- */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-gray-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-brand-blue" />
                <h3 className="text-lg font-bold text-brand-navy">Add New Committee</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCommittee} className="p-6 space-y-4">
              {formError && (
                <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2">
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}
              {formSuccess && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span>{formSuccess}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                  Committee Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sports & Recreation"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-blue focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                  Login / Contact Email *
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. sports@campusresolve.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-blue focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                  Password (for committee login) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Set initial password (min. 6 chars)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-brand-blue focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                  Description
                </label>
                <textarea
                  placeholder="Describe the committee's scope and duties..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-brand-blue focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                  Icon
                </label>
                <select
                  value={iconKey}
                  onChange={(e) => setIconKey(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-blue focus:bg-white cursor-pointer"
                >
                  <option value="building">Building (General)</option>
                  <option value="laptop">Laptop (Technical)</option>
                  <option value="wrench">Wrench (Maintenance)</option>
                  <option value="scale">Scale (Grievance / Legal)</option>
                </select>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 font-medium rounded-xl hover:bg-gray-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-brand-blue hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium rounded-xl shadow-sm transition-all"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Creating Committee…
                    </>
                  ) : (
                    "Create Committee"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
