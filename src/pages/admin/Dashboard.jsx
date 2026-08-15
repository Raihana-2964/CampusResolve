import { useState } from "react";
import { UploadCloud, UserPlus, CheckCircle, XCircle } from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";

// Your Supabase project's Edge Functions base URL.
const FUNCTIONS_URL = "https://gmebknchiuqoytjnmhuz.supabase.co/functions/v1";

const stats = [
    { label: "Students", value: 0, color: "text-blue-700", bg: "bg-blue-50" },
    { label: "Committees", value: 0, color: "text-amber-700", bg: "bg-amber-50" },
    { label: "Complaints", value: 0, color: "text-green-700", bg: "bg-green-50" },
    { label: "Overdue", value: 0, color: "text-red-700", bg: "bg-red-50" },
];

const HEADER_ALIASES = {
    name: "full_name",
    fullname: "full_name",
    "full name": "full_name",
    semester: "year_of_study",
    "year of study": "year_of_study",
    dept: "department",
};

export default function Dashboard() {
    const [csvFile, setCsvFile] = useState(null);
    const [importLoading, setImportLoading] = useState(false);
    const [importResult, setImportResult] = useState(null);

    const [committeeForm, setCommitteeForm] = useState({ email: '', full_name: '', committee_name: '', designation: '' });
    const [committeeLoading, setCommitteeLoading] = useState(false);
    const [committeeResult, setCommitteeResult] = useState(null);

    const handleFileUpload = (e) => {
        setCsvFile(e.target.files[0]);
        setImportResult(null);
    };

    const parseCSV = async (file) => {
        const text = await file.text();
        const rows = text.split('\n').map(row => row.trim()).filter(Boolean);
        if (rows.length < 2) return [];

        const headers = rows[0]
            .split(',')
            .map(h => h.trim().toLowerCase())
            .map(h => HEADER_ALIASES[h] || h);

        const data = [];

        for (let i = 1; i < rows.length; i++) {
            const values = rows[i].split(',').map(v => v.trim());
            const rowData = {};
            headers.forEach((header, index) => {
                rowData[header] = values[index];
            });
            if (rowData.email && rowData.usn) {
                data.push(rowData);
            }
        }
        return data;
    };

    const handleImport = async () => {
        if (!csvFile) return;
        setImportLoading(true);
        setImportResult(null);

        try {
            const students = await parseCSV(csvFile);
            if (students.length === 0) {
                setImportResult({ error: "No valid rows found in CSV." });
                setImportLoading(false);
                return;
            }

            const { data: { session } } = await supabase.auth.getSession();

            const response = await fetch(`${FUNCTIONS_URL}/admin-bulk-import-students`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify({ students })
            });

            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'Import failed');

            setImportResult({ success: result.success, failed: result.failed });
        } catch (error) {
            setImportResult({ error: error.message });
        } finally {
            setImportLoading(false);
        }
    };

    const handleAddCommittee = async (e) => {
        e.preventDefault();
        setCommitteeLoading(true);
        setCommitteeResult(null);

        try {
            const { data: { session } } = await supabase.auth.getSession();

            const response = await fetch(`${FUNCTIONS_URL}/admin-add-committee-member`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify(committeeForm)
            });

            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'Failed to add committee member');

            setCommitteeResult({ success: true, tempPassword: result.tempPassword });
            setCommitteeForm({ email: '', full_name: '', committee_name: '', designation: '' });
        } catch (error) {
            setCommitteeResult({ error: error.message });
        } finally {
            setCommitteeLoading(false);
        }
    };

    return (
        <div>
            <h1 className="text-xl font-bold text-brand-navy mb-6">Dashboard</h1>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                {stats.map(({ label, value, color, bg }) => (
                    <div key={label} className={`rounded-xl p-5 ${bg}`}>
                        <p className={`text-sm font-medium ${color}`}>{label}</p>
                        <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                        <UploadCloud className="w-5 h-5 text-brand-blue" />
                        <h2 className="font-semibold text-brand-navy">Bulk Import Students</h2>
                    </div>
                    <p className="text-gray-500 text-sm mb-4">
                        Upload a CSV file with columns: <code>full_name (or name), usn, password, email, department, year_of_study (or semester), batch</code>. The <code>password</code> column is the login password you're assigning each student.
                    </p>
                    <div className="flex gap-3 items-center mb-4">
                        <input
                            type="file"
                            accept=".csv"
                            onChange={handleFileUpload}
                            className="block w-full text-sm text-gray-500
                                file:mr-4 file:py-2 file:px-4
                                file:rounded-lg file:border-0
                                file:text-sm file:font-semibold
                                file:bg-blue-50 file:text-brand-blue
                                hover:file:bg-blue-100"
                        />
                        <button
                            onClick={handleImport}
                            disabled={!csvFile || importLoading}
                            className="px-4 py-2 bg-brand-navy text-white rounded-lg text-sm font-medium disabled:opacity-50"
                        >
                            {importLoading ? "Importing..." : "Import"}
                        </button>
                    </div>

                    {importResult && (
                        <div className="mt-4 p-4 bg-gray-50 rounded-lg text-sm">
                            {importResult.error ? (
                                <p className="text-red-600 flex items-center gap-2"><XCircle className="w-4 h-4" /> {importResult.error}</p>
                            ) : (
                                <div>
                                    <p className="text-green-600 font-medium flex items-center gap-2 mb-2">
                                        <CheckCircle className="w-4 h-4" /> Successfully imported {importResult.success.length} students.
                                    </p>
                                    {importResult.failed?.length > 0 && (
                                        <div className="text-red-600">
                                            <p className="font-medium mb-1">Failed ({importResult.failed.length}):</p>
                                            <ul className="list-disc pl-5 max-h-32 overflow-y-auto">
                                                {importResult.failed.map((f, i) => (
                                                    <li key={i}>{f.row.email || f.row.usn}: {f.reason}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                        <UserPlus className="w-5 h-5 text-brand-blue" />
                        <h2 className="font-semibold text-brand-navy">Add Committee Member</h2>
                    </div>

                    <form onSubmit={handleAddCommittee} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Full Name</label>
                                <input required type="text" value={committeeForm.full_name} onChange={e => setCommitteeForm({ ...committeeForm, full_name: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
                                <input required type="email" value={committeeForm.email} onChange={e => setCommitteeForm({ ...committeeForm, email: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Committee Name</label>
                                <select 
                                    required 
                                    value={committeeForm.committee_name} 
                                    onChange={e => setCommitteeForm({ ...committeeForm, committee_name: e.target.value })} 
                                    className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
                                >
                                    <option value="">Select Committee</option>
                                    <option value="technical_support">Technical Support Committee</option>
                                    <option value="maintenance">Maintenance Committee</option>
                                    <option value="grievance">Grievance Committee</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Designation</label>
                                <input required type="text" value={committeeForm.designation} onChange={e => setCommitteeForm({ ...committeeForm, designation: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
                            </div>
                        </div>
                        <button
                            type="submit"
                            disabled={committeeLoading}
                            className="w-full px-4 py-2 bg-brand-navy text-white rounded-lg text-sm font-medium disabled:opacity-50"
                        >
                            {committeeLoading ? "Adding..." : "Add Member"}
                        </button>
                    </form>

                    {committeeResult && (
                        <div className={`mt-4 p-3 rounded-lg text-sm flex items-start gap-2 ${committeeResult.error ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-700'}`}>
                            {committeeResult.error ? (
                                <><XCircle className="w-4 h-4 mt-0.5 shrink-0" /> {committeeResult.error}</>
                            ) : (
                                <div className="flex gap-2">
                                    <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="font-medium">Committee member added successfully!</p>
                                        <p className="mt-1 font-mono bg-green-100 px-2 py-1 rounded inline-block text-xs">
                                            Temporary Password: {committeeResult.tempPassword}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}