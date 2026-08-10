import { Link } from "react-router-dom";
import { User, Users, ShieldCheck, ArrowLeft } from "lucide-react";

const roles = [
  { key: "student", label: "Student", icon: User, color: "text-green-600", bg: "bg-green-50", ring: "hover:ring-green-400" },
  { key: "committee", label: "Committee", icon: Users, color: "text-brand-blue", bg: "bg-blue-50", ring: "hover:ring-brand-blue" },
  { key: "admin", label: "Admin", icon: ShieldCheck, color: "text-red-600", bg: "bg-red-50", ring: "hover:ring-red-400" },
];

export default function SelectRole() {
  return (
    <section
      className="min-h-screen flex items-center justify-center px-5 text-center"
      style={{
        backgroundImage:
          "linear-gradient(180deg, rgba(10,14,33,0.55), rgba(10,14,33,0.55)), url('/kju_bg.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="max-w-2xl w-full py-16">
        <h1 className="text-white font-extrabold text-3xl sm:text-4xl">
          Smart Campus Complaint Resolution System
        </h1>
        <p className="text-white/80 mt-2 text-sm sm:text-base">Together for a Better Campus</p>
        <p className="text-white/90 mt-8 mb-6 text-sm sm:text-base">Select Your Role to Continue</p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {roles.map(({ key, label, icon: Icon, color, bg, ring }) => (
            <Link
              key={key}
              to={`/login/${key}`}
              className={`flex flex-col items-center justify-center gap-3 bg-white rounded-xl p-6 shadow-lg ring-2 ring-transparent ${ring} transition`}
            >
              <span className={`w-14 h-14 rounded-full ${bg} flex items-center justify-center`}>
                <Icon className={`w-7 h-7 ${color}`} />
              </span>
              <span className="font-semibold text-brand-navy">{label}</span>
            </Link>
          ))}
        </div>

        <div className="mt-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-white/90 hover:text-white font-medium transition-colors hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </div>
    </section>
  );
}