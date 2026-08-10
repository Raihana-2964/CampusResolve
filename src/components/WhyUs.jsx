import {
  ClipboardList,
  UserCog,
  Clock,
  BarChart3,
  ShieldCheck,
  Rocket,
} from "lucide-react";

const features = [
  {
    icon: ClipboardList,
    title: "Centralized & Transparent",
    desc: "All complaints in one place with full visibility and accountability.",
  },
  {
    icon: UserCog,
    title: "Role-based Access",
    desc: "Secure access for students, committees, and admins based on their roles.",
  },
  {
    icon: Clock,
    title: "Real-time Tracking",
    desc: "Track complaint status in real-time with automated updates.",
  },
  {
    icon: BarChart3,
    title: "Analytics & Reports",
    desc: "Get actionable insights with powerful analytics and reports.",
  },
  {
    icon: ShieldCheck,
    title: "Secure & Reliable",
    desc: "Built with enterprise-grade security to protect your data and privacy.",
  },
  {
    icon: Rocket,
    title: "Scalable & Extensible",
    desc: "Designed to grow with your campus needs and future expansions.",
  },
];

export default function WhyUs() {
  return (
    <section id="why" className="max-w-7xl mx-auto px-5 md:px-8 py-16 text-center scroll-mt-20">
      <p className="text-brand-blue font-semibold text-sm tracking-wide">
        WHY CAMPUSRESOLVE?
      </p>
      <h2 className="text-2xl sm:text-3xl font-bold text-brand-navy mt-2">
        Built for Transparency. Designed for Impact.
      </h2>
      <div className="w-14 h-1 bg-brand-blue mx-auto mt-4 rounded-full" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-12">
        {features.map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="border border-gray-100 rounded-xl p-6 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-1.5 hover:shadow-xl active:scale-95 active:shadow-md"
          >
            <div className="w-14 h-14 rounded-full bg-brand-tint flex items-center justify-center mx-auto">
              <Icon className="w-6 h-6 text-brand-blue" strokeWidth={1.8} />
            </div>
            <h3 className="font-semibold text-brand-navy mt-4">{title}</h3>
            <p className="text-gray-500 text-sm mt-2 leading-relaxed">
              {desc}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
