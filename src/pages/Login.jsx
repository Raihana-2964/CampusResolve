import { useParams, Navigate } from "react-router-dom";
import LoginForm from "../components/LoginForm";

const VALID_ROLES = ["student", "committee", "admin"];

export default function Login() {
  const { role } = useParams();

  if (!VALID_ROLES.includes(role)) {
    return <Navigate to="/select-role" replace />;
  }

  return <LoginForm role={role} />;
}