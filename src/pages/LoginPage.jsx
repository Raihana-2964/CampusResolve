import { useParams, Navigate } from "react-router-dom";
import LoginForm from "../components/LoginForm.jsx";

const VALID_ROLES = ["student", "committee", "admin"];

export default function LoginPage() {
  const { role } = useParams();

  if (!VALID_ROLES.includes(role)) {
    return <Navigate to="/select-role" replace />;
  }

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center px-5 py-10"
      style={{
        backgroundImage:
          "linear-gradient(180deg, rgba(10,14,33,0.85), rgba(10,14,33,0.85)), url('/kju_bg.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      <div className="w-full max-w-md text-center">
        <h1
          className="text-white font-extrabold text-2xl sm:text-3xl leading-snug mb-2"
          style={{ textShadow: "0 2px 12px rgba(0,0,0,0.6)" }}
        >
          Smart Campus <br />
          Complaint Resolution System
        </h1>
        <p
          className="text-white/90 text-sm sm:text-base italic mb-8"
          style={{ textShadow: "0 1px 6px rgba(0,0,0,0.5)" }}
        >
          Together for a Better Campus
        </p>

        <LoginForm role={role} />
      </div>
    </div>
  );
}