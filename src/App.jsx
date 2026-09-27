import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Hero from "./components/Hero.jsx";
import WhyUs from "./components/WhyUs.jsx";
import About from "./components/About.jsx";
import FeatureStrip from "./components/FeatureStrip.jsx";
import Footer from "./components/Footer.jsx";
import RoleSelection from "./pages/RoleSelection.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import SetPassword from "./pages/SetPassword.jsx";
import AdminLayout from "./layouts/AdminLayout.jsx";
import StudentLayout from "./layouts/StudentLayout.jsx";
import Dashboard from "./pages/admin/Dashboard.jsx";
import Users from "./pages/admin/Users.jsx";
import Committees from "./pages/admin/Committees.jsx";
import Complaints from "./pages/admin/Complaints.jsx";
import Reports from "./pages/admin/Reports.jsx";
import StudentDashboard from "./pages/student/Dashboard.jsx";
import CommitteeDashboard from "./pages/committee/Dashboard.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import RaiseComplaint from "./pages/student/Raisecomplaint.jsx";
import ComplaintSubmitted from "./pages/student/ComplaintSubmitted.jsx";
import MyComplaints from "./pages/student/MyComplaints.jsx";
import Notifications from "./pages/student/Notifications.jsx";
import Feedback from "./pages/student/Feedback.jsx";
import Profile from "./pages/student/Profile.jsx";

function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <Hero />
      <WhyUs />
      <About />
      <FeatureStrip />
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/select-role" element={<RoleSelection />} />
      <Route path="/login/:role" element={<LoginPage />} />
      <Route path="/forgot-password/:role" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route path="/student/set-password" element={<SetPassword />} />
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="raise-complaint" element={<RaiseComplaint />} />
        <Route path="complaint-submitted" element={<ComplaintSubmitted />} />
        <Route path="my-complaints" element={<MyComplaints />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="feedback" element={<Feedback />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route
        path="/committee/dashboard"
        element={
          <ProtectedRoute committeeOnly>
            <CommitteeDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="users" element={<Users />} />
        <Route path="committees" element={<Committees />} />
        <Route path="complaints" element={<Complaints />} />
        <Route path="reports" element={<Reports />} />
      </Route>
    </Routes>
  );
}
