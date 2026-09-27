import { useEffect, useState } from "react";
import {
  ClipboardList,
  Search,
  Filter,
  XCircle,
  Eye,
  X,
  MapPin,
  Calendar,
  User,
  Building2,
  Tag,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";

const STATUS_STYLES = {
  open: "bg-blue-100 text-blue-700 border-blue-200",
  in_progress: "bg-indigo-100 text-indigo-700 border-indigo-200",
  resolved: "bg-emerald-100 text-emerald-700 border-emerald-200",
  rejected: "bg-red-100 text-red-700 border-red-200",
};

const PRIORITY_STYLES = {
  high: "bg-red-100 text-red-700 border-red-200",
  medium: "bg-amber-100 text-amber-700 border-amber-200",
  low: "bg-gray-100 text-gray-700 border-gray-200",
};

function statusLabel(status) {
  if (!status) return "Open";
  return status
    .split("_")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

function formatDate(isoString) {
  if (!isoString) return "—";
  return new Date(isoString).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatDateTime(isoString) {
  if (!isoString) return "—";
  return new Date(isoString).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Complaints() {
  const [complaints, setComplaints] = useState([]);
  const [studentsMap, setStudentsMap] = useState({});
  const [committees, setCommittees] = useState([]);
  const [committeeMap, setCommitteeMap] = useState({});
  const [loading, setLoading] = useState(true);

  // Explicit error states to fail loudly
  const [complaintsError, setComplaintsError] = useState(null);
  const [committeeError, setCommitteeError] = useState(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [committeeFilter, setCommitteeFilter] = useState("all");

  // Selected complaint for modal view
  const [selectedComplaint, setSelectedComplaint] = useState(null);

  useEffect(() => {
    loadComplaintsData();
  }, []);

  const loadComplaintsData = async () => {
    setLoading(true);
    setComplaintsError(null);
    setCommitteeError(null);

    try {
      const [complaintsRes, studentsRes, committeesRes] = await Promise.all([
        supabase
          .from("complaints")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("students")
          .select("id, name, usn, email, department"),
        supabase
          .from("committees")
          .select("id, name, role_key"),
      ]);

      if (complaintsRes.error) {
        console.error("Error loading complaints:", complaintsRes.error);
        setComplaintsError(complaintsRes.error.message || "Failed to load complaints.");
        setComplaints([]);
      } else {
        setComplaints(complaintsRes.data || []);
      }

      if (committeesRes.error) {
        console.error("Error loading committees:", committeesRes.error);
        setCommitteeError(committeesRes.error.message || "Failed to load committees.");
        setCommittees([]);
      } else {
        const loadedCommittees = committeesRes.data || [];
        setCommittees(loadedCommittees);
        const cMap = {};
        loadedCommittees.forEach((c) => {
          cMap[c.role_key] = c.name;
        });
        setCommitteeMap(cMap);
      }

      // Build students map
      if (studentsRes.data) {
        const sMap = {};
        studentsRes.data.forEach((s) => {
          sMap[s.id] = s;
        });
        setStudentsMap(sMap);
      }
    } catch (err) {
      console.error("Error loading complaints data:", err);
      setComplaintsError(err.message || "Failed to load complaints data.");
    } finally {
      setLoading(false);
    }
  };

  // Client-side filtering
  const filteredComplaints = complaints.filter((c) => {
    // Status filter
    if (statusFilter !== "all" && c.status !== statusFilter) {
      return false;
    }

    // Committee filter (check role_key matching assigned_committee)
    if (committeeFilter !== "all" && c.assigned_committee !== committeeFilter) {
      return false;
    }

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const codeMatch = c.complaint_code?.toLowerCase().includes(q);
      const titleMatch = c.title?.toLowerCase().includes(q);
      const student = studentsMap[c.student_id];
      const studentNameMatch = student?.name?.toLowerCase().includes(q);
      const studentUsnMatch = student?.usn?.toLowerCase().includes(q);

      if (!codeMatch && !titleMatch && !studentNameMatch && !studentUsnMatch) {
        return false;
      }
    }

    return true;
  });

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-brand-navy tracking-tight">
            Complaints Oversight
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Read-only admin view of all student complaints across departments
          </p>
        </div>

        <button
          onClick={loadComplaintsData}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 shadow-sm transition-colors self-start md:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* ---- Explicit Error State: Complaints Fetch Failure ---- */}
      {complaintsError && (
        <div className="mb-4 p-4 bg-red-50 text-red-800 rounded-xl border border-red-200 flex items-start gap-3">
          <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm">Something went wrong loading complaints:</p>
            <p className="font-mono text-xs text-red-700 mt-0.5">{complaintsError}</p>
          </div>
        </div>
      )}

      {/* ---- Explicit Error State: Committees Fetch Failure ---- */}
      {committeeError && (
        <div className="mb-6 p-4 bg-amber-50 text-amber-900 rounded-xl border border-amber-200 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm">Something went wrong loading committees:</p>
            <p className="font-mono text-xs text-amber-800 mt-0.5">{committeeError}</p>
            {committeeError.includes("schema cache") && (
              <p className="text-xs text-amber-700 mt-1">
                Notice: The <code className="font-semibold">committees</code> table was not found in the schema cache.
                Committee filter options and labels will populate once the table is live in Supabase.
              </p>
            )}
          </div>
        </div>
      )}

      {/* ---- Search and Filters Card ---- */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Search Input */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by Complaint Code, Title, Student Name, or USN..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-blue focus:bg-white transition-all"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap sm:flex-nowrap gap-3 w-full md:w-auto">
          {/* Status Filter */}
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 w-full sm:w-auto">
            <Filter className="w-4 h-4 text-gray-400 shrink-0" />
            <span className="text-xs font-medium text-gray-500 uppercase shrink-0">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-sm font-medium text-brand-navy focus:outline-none cursor-pointer w-full"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {/* Committee Filter */}
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 w-full sm:w-auto">
            <Building2 className="w-4 h-4 text-gray-400 shrink-0" />
            <span className="text-xs font-medium text-gray-500 uppercase shrink-0">Committee:</span>
            <select
              value={committeeFilter}
              onChange={(e) => setCommitteeFilter(e.target.value)}
              className="bg-transparent text-sm font-medium text-brand-navy focus:outline-none cursor-pointer w-full"
            >
              <option value="all">All Committees</option>
              {committees.map((comm) => (
                <option key={comm.id} value={comm.role_key}>
                  {comm.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ---- Complaints Table Card ---- */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-brand-blue" />
            <h2 className="font-semibold text-brand-navy">
              Complaints {!loading && `(${filteredComplaints.length})`}
            </h2>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-500 text-sm">
            <div className="w-8 h-8 border-4 border-brand-blue/20 border-t-brand-blue rounded-full animate-spin mx-auto mb-3" />
            Loading complaints data...
          </div>
        ) : filteredComplaints.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <ClipboardList className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="font-medium text-gray-700">No complaints found</p>
            <p className="text-xs text-gray-400 mt-1">
              Try adjusting your search query or filter selection.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="text-xs font-semibold text-gray-500 bg-gray-50/70 border-b border-gray-100 uppercase tracking-wider">
                  <th className="px-6 py-3.5">Code</th>
                  <th className="px-6 py-3.5">Title</th>
                  <th className="px-6 py-3.5">Committee / Category</th>
                  <th className="px-6 py-3.5">Student</th>
                  <th className="px-6 py-3.5">Priority</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Created</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {filteredComplaints.map((c) => {
                  const student = studentsMap[c.student_id];
                  const committeeName =
                    committeeMap[c.assigned_committee] || c.category || c.assigned_committee || "—";
                  const statusClass =
                    STATUS_STYLES[c.status] || STATUS_STYLES.open;
                  const priorityClass =
                    PRIORITY_STYLES[c.priority?.toLowerCase()] || PRIORITY_STYLES.medium;

                  return (
                    <tr key={c.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-6 py-4 font-mono font-medium text-brand-navy">
                        {c.complaint_code || `CMP-${c.id}`}
                      </td>
                      <td className="px-6 py-4 font-medium text-gray-900 max-w-xs truncate">
                        {c.title}
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs font-medium text-gray-700 bg-gray-100 px-2.5 py-1 rounded-md">
                          {committeeName}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {student ? (
                          <div>
                            <p className="font-medium text-gray-900 leading-tight">{student.name}</p>
                            <p className="text-xs text-gray-400 font-mono mt-0.5">{student.usn}</p>
                          </div>
                        ) : (
                          <span className="font-mono text-xs text-gray-500 truncate max-w-[120px] inline-block">
                            {c.student_id}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-medium border capitalize ${priorityClass}`}
                        >
                          {c.priority || "medium"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-medium border ${statusClass}`}
                        >
                          {statusLabel(c.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-500 whitespace-nowrap">
                        {formatDate(c.created_at)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => setSelectedComplaint(c)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-brand-blue hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ---- Read-Only Details Modal ---- */}
      {selectedComplaint && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl border border-gray-200 flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
              <div>
                <span className="text-xs font-mono font-medium text-brand-blue">
                  {selectedComplaint.complaint_code || `CMP-${selectedComplaint.id}`}
                </span>
                <h3 className="text-lg font-bold text-brand-navy">Complaint Details</h3>
              </div>
              <button
                onClick={() => setSelectedComplaint(null)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              <div>
                <h4 className="text-xl font-bold text-gray-900 mb-2">{selectedComplaint.title}</h4>
                <div className="flex flex-wrap gap-2">
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full font-medium border ${
                      STATUS_STYLES[selectedComplaint.status] || STATUS_STYLES.open
                    }`}
                  >
                    {statusLabel(selectedComplaint.status)}
                  </span>
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full font-medium border capitalize ${
                      PRIORITY_STYLES[selectedComplaint.priority?.toLowerCase()] || PRIORITY_STYLES.medium
                    }`}
                  >
                    Priority: {selectedComplaint.priority || "Medium"}
                  </span>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 font-medium">
                    {committeeMap[selectedComplaint.assigned_committee] ||
                      selectedComplaint.category ||
                      selectedComplaint.assigned_committee}
                  </span>
                </div>
              </div>

              {/* Grid Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 rounded-xl p-4 border border-gray-100 text-sm">
                <div className="flex items-start gap-2.5">
                  <User className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-gray-400 font-medium">Student</p>
                    {studentsMap[selectedComplaint.student_id] ? (
                      <p className="font-semibold text-gray-900">
                        {studentsMap[selectedComplaint.student_id].name} (
                        {studentsMap[selectedComplaint.student_id].usn})
                      </p>
                    ) : (
                      <p className="font-mono text-xs text-gray-700">{selectedComplaint.student_id}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-gray-400 font-medium">Location</p>
                    <p className="font-medium text-gray-800">
                      {selectedComplaint.location || "Not specified"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-gray-400 font-medium">Date Submitted</p>
                    <p className="font-medium text-gray-800">
                      {formatDateTime(selectedComplaint.created_at)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Building2 className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-gray-400 font-medium">Assigned Committee</p>
                    <p className="font-medium text-gray-800">
                      {committeeMap[selectedComplaint.assigned_committee] ||
                        selectedComplaint.assigned_committee ||
                        "—"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <h5 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                  Description
                </h5>
                <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                  {selectedComplaint.description || "No description provided."}
                </p>
              </div>

              {/* Images */}
              {selectedComplaint.image_url && (
                <div>
                  <h5 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                    Submitted Image
                  </h5>
                  <img
                    src={selectedComplaint.image_url}
                    alt="Complaint attachment"
                    className="max-h-60 rounded-xl border border-gray-200 object-cover"
                  />
                </div>
              )}

              {selectedComplaint.in_progress_image_url && (
                <div>
                  <h5 className="text-xs font-semibold text-indigo-500 uppercase tracking-wide mb-2">
                    In Progress Photo (Uploaded by Committee)
                  </h5>
                  <img
                    src={selectedComplaint.in_progress_image_url}
                    alt="In Progress attachment"
                    className="max-h-60 rounded-xl border border-indigo-200 object-cover"
                  />
                </div>
              )}

              {selectedComplaint.resolution_image_url && (
                <div>
                  <h5 className="text-xs font-semibold text-emerald-600 uppercase tracking-wide mb-2">
                    Resolution Photo (Uploaded by Committee)
                  </h5>
                  <img
                    src={selectedComplaint.resolution_image_url}
                    alt="Resolution attachment"
                    className="max-h-60 rounded-xl border border-emerald-200 object-cover"
                  />
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end">
              <button
                onClick={() => setSelectedComplaint(null)}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium text-sm rounded-xl transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
