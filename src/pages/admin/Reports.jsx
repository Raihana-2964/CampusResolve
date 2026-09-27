import { useEffect, useState } from "react";
import {
  FileBarChart,
  Download,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  Inbox,
  Building2,
  RefreshCw,
  FileText,
} from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { supabase } from "../../lib/supabaseClient.js";

function formatDate(isoString) {
  if (!isoString) return "—";
  return new Date(isoString).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function statusLabel(status) {
  if (!status) return "Open";
  return status
    .split("_")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

export default function Reports() {
  const [complaints, setComplaints] = useState([]);
  const [committees, setCommittees] = useState([]);
  const [committeeMap, setCommitteeMap] = useState({});
  const [loading, setLoading] = useState(true);

  // Explicit separate error states so issues are clear and fail loudly
  const [complaintsError, setComplaintsError] = useState(null);
  const [committeesError, setCommitteesError] = useState(null);

  useEffect(() => {
    loadReportsData();
  }, []);

  const loadReportsData = async () => {
    setLoading(true);
    setComplaintsError(null);
    setCommitteesError(null);

    // Fetch complaints and committees independently so one failure does not suppress the other
    const [complaintsRes, committeesRes] = await Promise.all([
      supabase
        .from("complaints")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("committees")
        .select("id, name, role_key, email"),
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
      setCommitteesError(committeesRes.error.message || "Failed to load committees.");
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

    setLoading(false);
  };

  // Stats calculation
  const totalComplaints = complaints.length;
  const openCount = complaints.filter((c) => c.status === "open").length;
  const inProgressCount = complaints.filter((c) => c.status === "in_progress").length;
  const resolvedCount = complaints.filter((c) => c.status === "resolved").length;
  const rejectedCount = complaints.filter((c) => c.status === "rejected").length;

  // Committee breakdown calculation
  // Group by committees table rows first, plus any role_key present in complaints
  const committeeBreakdown = committees.map((comm) => {
    const commComplaints = complaints.filter(
      (c) => c.assigned_committee === comm.role_key
    );
    const total = commComplaints.length;
    const open = commComplaints.filter((c) => c.status === "open").length;
    const inProgress = commComplaints.filter((c) => c.status === "in_progress").length;
    const resolved = commComplaints.filter((c) => c.status === "resolved").length;
    const rejected = commComplaints.filter((c) => c.status === "rejected").length;
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

    return {
      id: comm.id,
      name: comm.name,
      role_key: comm.role_key,
      total,
      open,
      inProgress,
      resolved,
      rejected,
      resolutionRate,
    };
  });

  // Check if complaints has assigned_committee values not in the loaded committees list
  const knownRoles = new Set(committees.map((c) => c.role_key));
  const unmappedComplaints = complaints.filter(
    (c) => c.assigned_committee && !knownRoles.has(c.assigned_committee)
  );

  if (unmappedComplaints.length > 0) {
    const unmappedGroups = {};
    unmappedComplaints.forEach((c) => {
      const role = c.assigned_committee;
      if (!unmappedGroups[role]) unmappedGroups[role] = [];
      unmappedGroups[role].push(c);
    });

    Object.entries(unmappedGroups).forEach(([role, list]) => {
      const total = list.length;
      const open = list.filter((c) => c.status === "open").length;
      const inProgress = list.filter((c) => c.status === "in_progress").length;
      const resolved = list.filter((c) => c.status === "resolved").length;
      const rejected = list.filter((c) => c.status === "rejected").length;
      const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

      committeeBreakdown.push({
        id: `unmapped-${role}`,
        name: role.replace(/_/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase()),
        role_key: role,
        total,
        open,
        inProgress,
        resolved,
        rejected,
        resolutionRate,
      });
    });
  }

  // Handle PDF Generation & Download via jsPDF & jspdf-autotable
  const handleDownloadPDF = () => {
    try {
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

      // Title & Header
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.setTextColor(15, 23, 42); // slate-900 / brand-navy
      doc.text("CampusResolve — Complaint Report", 14, 18);

      const generatedOn = new Date().toLocaleString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139); // slate-500
      doc.text(`Generated on: ${generatedOn}`, 14, 24);

      // Section 1: Summary Statistics Table
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text("1. Overall Complaint Summary", 14, 34);

      autoTable(doc, {
        startY: 37,
        head: [["Total Complaints", "Open", "In Progress", "Resolved", "Rejected"]],
        body: [[totalComplaints, openCount, inProgressCount, resolvedCount, rejectedCount]],
        theme: "grid",
        headStyles: {
          fillColor: [30, 58, 138], // brand blue / navy
          textColor: [255, 255, 255],
          fontStyle: "bold",
          halign: "center",
        },
        bodyStyles: {
          halign: "center",
          fontStyle: "bold",
          fontSize: 10,
        },
      });

      // Section 2: Committee Breakdown Table
      const afterStatsY = doc.lastAutoTable.finalY + 10;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text("2. Per-Committee Breakdown", 14, afterStatsY);

      const breakdownRows =
        committeeBreakdown.length > 0
          ? committeeBreakdown.map((row) => [
              row.name,
              row.role_key,
              row.total,
              row.open,
              row.inProgress,
              row.resolved,
              row.rejected,
              `${row.resolutionRate}%`,
            ])
          : [["No committee data available", "—", "0", "0", "0", "0", "0", "0%"]];

      autoTable(doc, {
        startY: afterStatsY + 4,
        head: [
          [
            "Committee Name",
            "Role Key",
            "Total",
            "Open",
            "In Progress",
            "Resolved",
            "Rejected",
            "Resolution Rate",
          ],
        ],
        body: breakdownRows,
        theme: "striped",
        headStyles: {
          fillColor: [30, 58, 138],
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
        columnStyles: {
          0: { cellWidth: 45 },
          1: { cellWidth: 32 },
          2: { halign: "center" },
          3: { halign: "center" },
          4: { halign: "center" },
          5: { halign: "center" },
          6: { halign: "center" },
          7: { halign: "right", fontStyle: "bold" },
        },
      });

      // Section 3: All Complaints Table
      const afterBreakdownY = doc.lastAutoTable.finalY + 10;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text("3. Detailed Complaints Log", 14, afterBreakdownY);

      const complaintsRows =
        complaints.length > 0
          ? complaints.map((c) => [
              c.complaint_code || `CMP-${c.id}`,
              c.title || "—",
              committeeMap[c.assigned_committee] || c.category || c.assigned_committee || "—",
              (c.priority || "Medium").toUpperCase(),
              statusLabel(c.status),
              formatDate(c.created_at),
            ])
          : [["No complaints logged", "—", "—", "—", "—", "—"]];

      autoTable(doc, {
        startY: afterBreakdownY + 4,
        head: [["Complaint Code", "Title", "Committee", "Priority", "Status", "Date"]],
        body: complaintsRows,
        theme: "striped",
        headStyles: {
          fillColor: [30, 58, 138],
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
        columnStyles: {
          0: { cellWidth: 28, fontStyle: "bold" },
          1: { cellWidth: 50 },
          2: { cellWidth: 40 },
          3: { cellWidth: 20 },
          4: { cellWidth: 26 },
          5: { cellWidth: 24 },
        },
      });

      // Output and download PDF with dynamic date filename
      const dateStr = new Date().toISOString().slice(0, 10);
      doc.save(`campusresolve-report-${dateStr}.pdf`);
    } catch (err) {
      console.error("Error generating PDF:", err);
      alert("Failed to generate PDF report: " + err.message);
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-brand-navy tracking-tight">
            Reports & Analytics
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Overview of complaint metrics, committee performance, and PDF reports
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadReportsData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 shadow-sm transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            onClick={handleDownloadPDF}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 bg-brand-blue hover:bg-blue-700 disabled:opacity-50 text-white font-medium text-sm px-4 py-2.5 rounded-xl shadow-sm transition-all shrink-0"
          >
            <Download className="w-4 h-4" />
            Download Report (PDF)
          </button>
        </div>
      </div>

      {/* ---- Explicit Error State: Complaints Table ---- */}
      {complaintsError && (
        <div className="mb-4 p-4 bg-red-50 text-red-800 rounded-xl border border-red-200 flex items-start gap-3">
          <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm">Something went wrong loading complaints:</p>
            <p className="font-mono text-xs text-red-700 mt-0.5">{complaintsError}</p>
          </div>
        </div>
      )}

      {/* ---- Explicit Error State: Committees Table ---- */}
      {committeesError && (
        <div className="mb-6 p-4 bg-amber-50 text-amber-900 rounded-xl border border-amber-200 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm">Something went wrong loading committees:</p>
            <p className="font-mono text-xs text-amber-800 mt-0.5">{committeesError}</p>
            {committeesError.includes("schema cache") && (
              <p className="text-xs text-amber-700 mt-1">
                Notice: The <code className="font-semibold">committees</code> table could not be found in the schema cache.
                Once created in Supabase SQL editor and reloaded, committee names and breakdown will appear here.
              </p>
            )}
          </div>
        </div>
      )}

      {/* ---- Loading State ---- */}
      {loading && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12 text-center mb-8">
          <div className="w-10 h-10 border-4 border-brand-blue/20 border-t-brand-blue rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold text-brand-navy">Calculating statistics and reports...</p>
        </div>
      )}

      {/* ---- Stat Cards Row ---- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {/* Total */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
              Total Complaints
            </p>
            <p className="text-2xl font-extrabold text-brand-navy mt-1">
              {loading ? "…" : totalComplaints}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-brand-blue flex items-center justify-center">
            <Inbox className="w-5 h-5" />
          </div>
        </div>

        {/* Open */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Open</p>
            <p className="text-2xl font-extrabold text-blue-600 mt-1">
              {loading ? "…" : openCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        {/* In Progress */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
              In Progress
            </p>
            <p className="text-2xl font-extrabold text-indigo-600 mt-1">
              {loading ? "…" : inProgressCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        {/* Resolved */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Resolved</p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1">
              {loading ? "…" : resolvedCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Rejected */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Rejected</p>
            <p className="text-2xl font-extrabold text-red-600 mt-1">
              {loading ? "…" : rejectedCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
            <XCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ---- Per-Committee Breakdown Table Card ---- */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-brand-blue" />
            <h2 className="font-semibold text-brand-navy">Per-Committee Breakdown</h2>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-400 text-sm">
            Calculating breakdown data...
          </div>
        ) : committeeBreakdown.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-sm">
            No committee data available.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="text-xs font-semibold text-gray-500 bg-gray-50/70 border-b border-gray-100 uppercase tracking-wider">
                  <th className="px-6 py-3.5">Committee Name</th>
                  <th className="px-6 py-3.5">Role Key</th>
                  <th className="px-6 py-3.5 text-center">Total</th>
                  <th className="px-6 py-3.5 text-center">Open</th>
                  <th className="px-6 py-3.5 text-center">In Progress</th>
                  <th className="px-6 py-3.5 text-center">Resolved</th>
                  <th className="px-6 py-3.5 text-center">Rejected</th>
                  <th className="px-6 py-3.5 text-right">Resolution Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {committeeBreakdown.map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-6 py-4 font-semibold text-brand-navy">
                      {row.name}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-gray-500">
                      {row.role_key}
                    </td>
                    <td className="px-6 py-4 text-center font-semibold text-gray-900">
                      {row.total}
                    </td>
                    <td className="px-6 py-4 text-center text-blue-600 font-medium">
                      {row.open}
                    </td>
                    <td className="px-6 py-4 text-center text-indigo-600 font-medium">
                      {row.inProgress}
                    </td>
                    <td className="px-6 py-4 text-center text-emerald-600 font-medium">
                      {row.resolved}
                    </td>
                    <td className="px-6 py-4 text-center text-red-600 font-medium">
                      {row.rejected}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <div className="w-24 bg-gray-100 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-emerald-500 h-full rounded-full transition-all"
                            style={{ width: `${row.resolutionRate}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs font-bold text-gray-700 w-10 text-right">
                          {row.resolutionRate}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
