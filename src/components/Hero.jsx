import { Link } from "react-router-dom";
import { LogIn, ArrowRight } from "lucide-react";

const HEADER_OFFSET = 72;

function smoothScrollTo(id) {
  const el = document.getElementById(id);
  if (!el) return;

  const targetY =
    el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
  const startY = window.scrollY;
  const distance = targetY - startY;
  const duration = 600;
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

export default function Hero() {
  return (
    <section
      id="home"
      className="relative flex items-center justify-center text-center px-5"
      style={{
        backgroundImage:
          "linear-gradient(180deg, rgba(10,14,33,0.55), rgba(10,14,33,0.55)), url('/kju_bg.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        minHeight: "70vh",
      }}
    >
      <div className="max-w-3xl py-20">
        <h1 className="text-white font-extrabold text-4xl sm:text-5xl md:text-6xl leading-tight">
          Smart Campus <br className="hidden sm:block" />
          Operations Starts Here
        </h1>
        <p className="text-white/90 mt-6 text-base sm:text-lg max-w-xl mx-auto">
          A unified platform to raise, track and resolve complaints more
          efficiently.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/select-role"
            className="flex items-center gap-2 bg-white text-brand-navy font-semibold rounded-lg px-6 py-3 w-full sm:w-auto justify-center hover:bg-gray-100 transition-colors"
          >
            <LogIn className="w-4 h-4" />
            Login
          </Link>
          <a
            href="#about"
            onClick={(e) => {
              e.preventDefault();
              smoothScrollTo("about");
            }}
            className="flex items-center gap-2 bg-brand-blue text-white font-semibold rounded-lg px-6 py-3 w-full sm:w-auto justify-center hover:bg-brand-blue-dark transition-colors"
          >
            Learn More
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    </section>
  );
}
