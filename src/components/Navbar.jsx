import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, LogIn, Menu, X } from "lucide-react";

const links = ["Home", "Why", "About", "Features", "Contact"];
const sectionIds = links.map((l) => l.toLowerCase());

const HEADER_OFFSET = 72; // roughly the sticky navbar height, in px

function smoothScrollTo(id) {
  const el = document.getElementById(id);
  if (!el) return;

  const targetY =
    el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
  const startY = window.scrollY;
  const distance = targetY - startY;
  const duration = 600; // ms
  let startTime = null;

  function easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function step(timestamp) {
    if (startTime === null) startTime = timestamp;
    const elapsed = timestamp - startTime;
    const progress = Math.min(elapsed / duration, 1);
    window.scrollTo(0, startY + distance * easeInOutQuad(progress));
    if (progress < 1) requestAnimationFrame(step);
  }

  requestAnimationFrame(step);
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("home");

  const handleNavClick = (e, id) => {
    e.preventDefault();
    smoothScrollTo(id);
    setOpen(false);
  };

  // Scroll-spy: highlight whichever section is currently in view
  useEffect(() => {
    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActive(entry.target.id);
          }
        });
      },
      { rootMargin: "-40% 0px -55% 0px", threshold: 0 }
    );

    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-100">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-5 md:px-8 py-3">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-9 h-9 text-brand-blue" strokeWidth={1.8} />
          <div className="leading-tight">
            <p className="font-bold text-lg text-brand-navy">CampusResolve</p>
            <p className="text-xs text-gray-500 -mt-1">KJ University</p>
          </div>
        </div>

        {/* Desktop nav links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-700">
          {links.map((link, i) => {
            const id = sectionIds[i];
            const isActive = active === id;
            return (
              <a
                key={link}
                href={`#${id}`}
                onClick={(e) => handleNavClick(e, id)}
                className={
                  isActive
                    ? "text-brand-blue border-b-2 border-brand-blue pb-1"
                    : "hover:text-brand-blue transition-colors"
                }
              >
                {link}
              </a>
            );
          })}
        </nav>

        {/* Login button (desktop) */}
        <Link
          to="/select-role"
          className="hidden md:flex items-center gap-2 border border-gray-300 rounded-full px-4 py-2 text-sm font-medium hover:border-brand-blue hover:text-brand-blue transition-colors"
        >
          <LogIn className="w-4 h-4" />
          Login
        </Link>

        {/* Mobile menu toggle */}
        <button
          className="md:hidden text-brand-navy"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden px-5 pb-4 flex flex-col gap-3 text-sm font-medium text-gray-700 border-t border-gray-100">
          {links.map((link, i) => (
            <a
              key={link}
              href={`#${sectionIds[i]}`}
              className="py-1"
              onClick={(e) => handleNavClick(e, sectionIds[i])}
            >
              {link}
            </a>
          ))}
          <Link
            to="/select-role"
            className="flex items-center justify-center gap-2 border border-gray-300 rounded-full px-4 py-2 mt-2"
            onClick={() => setOpen(false)}
          >
            <LogIn className="w-4 h-4" />
            Login
          </Link>
        </div>
      )}
    </header>
  );
}
