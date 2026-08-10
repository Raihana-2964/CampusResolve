import { Landmark, Users, ShieldCheck, Bell, Settings } from "lucide-react";

const items = [
  {
    icon: Landmark,
    title: "Student-Centric",
    desc: "A platform designed to address student concerns quickly and effectively.",
  },
  {
    icon: Users,
    title: "Efficient Committees",
    desc: "Committees can manage, assign and resolve complaints with ease.",
  },
  {
    icon: ShieldCheck,
    title: "Accountable System",
    desc: "Ensure accountability at every step with transparent workflows.",
  },
  {
    icon: Bell,
    title: "Timely Notifications",
    desc: "Stay updated with real-time alerts and important notifications.",
  },
  {
    icon: Settings,
    title: "Better Operations",
    desc: "Improve campus operations through data-driven decisions.",
  },
];

export default function FeatureStrip() {
  return (
    <section id="features" className="bg-white pt-4 pb-20 scroll-mt-20">
      <div className="max-w-7xl mx-auto px-5 md:px-8">
        <div className="bg-brand-bg rounded-2xl grid grid-cols-2 md:grid-cols-5 gap-8 px-6 py-12 text-center shadow-sm">
          {items.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex flex-col items-center">
              <Icon className="w-8 h-8 text-brand-blue-dark" strokeWidth={1.8} />
              <h3 className="font-semibold text-brand-navy text-sm mt-4">
                {title}
              </h3>
              <p className="text-gray-500 text-xs mt-2 leading-relaxed">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
