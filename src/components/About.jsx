import {
  LayoutDashboard,
  MessageSquareWarning,
  Users2,
  Tags,
  BarChart3,
  Settings,
  Home,
  Plus,
  User,
} from "lucide-react";

export default function About() {
  return (
    <section id="about" className="bg-brand-bg py-16 mt-10 scroll-mt-20">
      <div className="max-w-7xl mx-auto px-5 md:px-8 grid md:grid-cols-2 gap-12 items-center">
        {/* Text column */}
        <div>
          <p className="text-brand-blue font-semibold text-sm tracking-wide">
            ABOUT CAMPUSRESOLVE
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-brand-navy mt-2">
            Empowering Our Campus Through Smarter Operations
          </h2>
          <div className="w-10 h-1 bg-brand-blue mt-4 rounded-full" />

          <p className="text-gray-600 mt-6 leading-relaxed">
            CampusResolve is an in-house platform built for KJ University to
            simplify and streamline complaint management across the campus.
          </p>
          <p className="text-gray-600 mt-4 leading-relaxed">
            Our mission is to create a safe, responsive and accountable
            campus environment through technology, transparency and
            collaboration.
          </p>
        </div>

        <DashboardMockup />
      </div>
    </section>
  );
}

const sidebarItems = [
  LayoutDashboard,
  MessageSquareWarning,
  Users2,
  Tags,
  BarChart3,
  Settings,
];

const stats = [
  { label: "Total Complaints", value: "1520", color: "text-brand-navy" },
  { label: "In Progress", value: "6", color: "text-yellow-500" },
  { label: "Resolved", value: "12", color: "text-green-600" },
  { label: "Closed", value: "0", color: "text-red-500" },
];

const recentComplaints = [
  { id: "CC2025/00402", name: "Mess Feed Quality", status: "In Progress" },
  { id: "CC2025/00401", name: "Wi-Fi Connectivity", status: "Resolved" },
  { id: "CC2025/00400", name: "Library Facilities", status: "Closed" },
];

const categories = [
  { label: "Mess / Food", color: "bg-blue-500" },
  { label: "Wi-Fi / Internet", color: "bg-green-500" },
  { label: "Maintenance", color: "bg-yellow-400" },
  { label: "Library Facilities", color: "bg-red-500" },
  { label: "Transport", color: "bg-purple-500" },
];

const myComplaints = [
  { name: "Mess Feed Quality", status: "In Progress" },
  { name: "Wi-Fi Connectivity", status: "Resolved" },
  { name: "Library Facilities", status: "In Progress" },
  { name: "Transport Delay", status: "Closed" },
  { name: "Maintenance issue", status: "Resolved" },
];

function StatusBadge({ status }) {
  const colors = {
    "In Progress": "bg-yellow-100 text-yellow-700",
    Resolved: "bg-green-100 text-green-700",
    Closed: "bg-red-100 text-red-700",
  };
  return (
    <span
      className={`text-[7px] px-1.5 py-0.5 rounded-full font-medium whitespace-nowrap ${colors[status]}`}
    >
      {status}
    </span>
  );
}

function DashboardMockup() {
  return (
    <div className="relative w-full max-w-xl mx-auto md:mx-0 md:ml-auto pb-6 sm:pr-10">
      {/* "Laptop" screen */}
      <div className="bg-brand-navy rounded-t-xl p-2 shadow-2xl">
        <div className="bg-white rounded-md overflow-hidden flex text-[8px]">
          {/* Sidebar */}
          <div className="bg-brand-navy w-12 py-4 flex flex-col gap-4 items-center flex-shrink-0">
            {sidebarItems.map((Icon, i) => (
              <Icon
                key={i}
                className={`w-3.5 h-3.5 ${i === 0 ? "text-white" : "text-white/50"}`}
              />
            ))}
          </div>

          {/* Main content */}
          <div className="flex-1 p-3 min-w-0">
            <p className="font-semibold text-gray-500 mb-2">Dashboard</p>

            <div className="grid grid-cols-4 gap-1.5 mb-3">
              {stats.map((s) => (
                <div key={s.label} className="bg-gray-50 rounded p-1.5 text-center">
                  <p className={`font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-gray-400 leading-tight mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="bg-gray-50 rounded p-2 min-w-0">
                <p className="font-semibold text-gray-400 mb-1.5">
                  Recent Complaints
                </p>
                {recentComplaints.map((c) => (
                  <div
                    key={c.id}
                    className="flex justify-between items-center gap-1 py-1 border-b border-gray-100 last:border-0"
                  >
                    <span className="text-gray-500 truncate">{c.name}</span>
                    <StatusBadge status={c.status} />
                  </div>
                ))}
              </div>

              <div className="bg-gray-50 rounded p-2">
                <p className="font-semibold text-gray-400 mb-1.5">
                  Complaints by Category
                </p>
                <div className="flex items-center gap-2">
                  <div
                    className="w-9 h-9 rounded-full flex-shrink-0"
                    style={{
                      background:
                        "conic-gradient(#3b82f6 0% 30%, #22c55e 30% 50%, #facc15 50% 70%, #ef4444 70% 85%, #a855f7 85% 100%)",
                    }}
                  />
                  <div className="flex flex-col gap-0.5">
                    {categories.map((c) => (
                      <div key={c.label} className="flex items-center gap-1">
                        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${c.color}`} />
                        <span className="text-gray-500 text-[6.5px] leading-tight">
                          {c.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* "Laptop" base / keyboard deck — trapezoid shape like a real laptop */}
      <div
        className="h-3 bg-gradient-to-b from-gray-300 to-gray-400 mx-[-6%]"
        style={{ clipPath: "polygon(4% 0, 96% 0, 100% 100%, 0 100%)" }}
      />
      <div className="h-1 bg-gray-400 rounded-b-full mx-[18%]" />

      {/* "Phone" — overlaps the bottom-right corner of the laptop, percentage-based so it scales */}
      <div
        className="hidden sm:flex absolute flex-col bg-white shadow-2xl border-[5px] border-brand-navy overflow-hidden text-[6px]"
        style={{
          width: "27%",
          aspectRatio: "9 / 19",
          right: "0%",
          bottom: "-4%",
          borderRadius: "1.1rem",
        }}
      >
        {/* notch */}
        <div className="w-6 h-1.5 bg-brand-navy rounded-full mx-auto mt-1 flex-shrink-0" />

        <div className="p-1.5 flex-1 overflow-hidden">
          <p className="font-semibold text-gray-500 mb-1">My Complaints</p>
          {myComplaints.map((c) => (
            <div key={c.name} className="py-0.5 border-b border-gray-100 last:border-0">
              <p className="text-gray-500 leading-tight truncate">{c.name}</p>
              <StatusBadge status={c.status} />
            </div>
          ))}
        </div>

        {/* bottom nav with labels */}
        <div className="flex justify-around items-center border-t border-gray-100 py-1.5 flex-shrink-0">
          {[
            { icon: Home, label: "Home" },
            { icon: Plus, label: "New Complaint" },
            { icon: User, label: "Profile" },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="flex flex-col items-center gap-0.5">
              <Icon
                className={`w-2.5 h-2.5 ${label === "Home" ? "text-brand-blue" : "text-gray-300"}`}
              />
              <span className="text-[4.5px] text-gray-400 leading-none text-center">
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
