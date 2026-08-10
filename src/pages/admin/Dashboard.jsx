const stats = [
    { label: "Students", value: 0, color: "text-blue-700", bg: "bg-blue-50" },
    { label: "Committees", value: 0, color: "text-amber-700", bg: "bg-amber-50" },
    { label: "Complaints", value: 0, color: "text-green-700", bg: "bg-green-50" },
    { label: "Overdue", value: 0, color: "text-red-700", bg: "bg-red-50" },
];

export default function Dashboard() {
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

            <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h2 className="font-semibold text-brand-navy mb-2">Recent Activity</h2>
                <p className="text-gray-500 text-sm">
                    No data available. Configure the system to get started.
                </p>
            </div>
        </div>
    );
}