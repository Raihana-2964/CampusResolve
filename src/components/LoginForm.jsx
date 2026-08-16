import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { supabase } from "../lib/supabaseClient.js";

const roleStyles = {
  student: { title: "Student Login", ring: "focus:ring-green-500", btn: "bg-green-600 hover:bg-green-700" },
  committee: { title: "Committee Login", ring: "focus:ring-brand-blue", btn: "bg-brand-blue hover:bg-brand-blue-dark" },
  admin: { title: "Admin Login", ring: "focus:ring-red-500", btn: "bg-red-600 hover:bg-red-700" },
};

export default function LoginForm({ role }) {
  const isStudent = role === "student";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const style = roleStyles[role] || roleStyles.student;

  async function handleSubmit(e) {
    e.preventDefault();

    if (!email.trim() || !password.trim()) {
      setError(
        isStudent
          ? "Please enter your email and password."
          : "Please fill in both fields."
      );
      return;
    }

    setError("");
    setLoading(true);

    try {
      // All roles now log in with their real email directly — there is no
      // USN-to-email translation anymore. Students' Auth emails are their
      // real institutional email addresses.
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      });

      if (authError) {
        setError(
          isStudent
            ? "Invalid email or password. Please check and try again."
            : authError.message
        );
        setLoading(false);
        return;
      }

      if (data?.session) {
        if (isStudent) {
          navigate("/student/dashboard");
        } else if (role === "committee") {
          navigate("/committee/dashboard");
        } else {
          navigate("/admin/dashboard");
        }
      }
    } catch (err) {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-8 w-full text-left">
      <h2 className="text-brand-navy font-bold text-2xl text-center mb-6">{style.title}</h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 ${style.ring}`}
            placeholder="you@example.com"
            required
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <Link
              to={`/forgot-password/${role || "student"}`}
              className="text-xs text-brand-navy hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`w-full border border-gray-300 rounded-lg px-3 py-2 pr-10 outline-none focus:ring-2 ${style.ring}`}
              placeholder="••••••••"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {isStudent && (
            <p className="text-xs text-gray-500 mt-1">
              Use the password provided by your institution.
            </p>
          )}
        </div>

        {error && <p className="text-red-600 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className={`w-full text-white font-semibold rounded-lg py-2.5 transition-colors disabled:opacity-60 ${style.btn}`}
        >
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>

      <Link
        to="/select-role"
        className="flex items-center justify-center gap-1 text-sm text-brand-navy mt-5 hover:underline"
      >
        <ArrowLeft className="w-4 h-4 text-brand-navy flex-shrink-0" />
        Back to role selection
      </Link>
    </div>
  );
}