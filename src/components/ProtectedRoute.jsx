import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabaseClient.js";

export default function ProtectedRoute({ children, allowedRoles }) {
    const [session, setSession] = useState(undefined); // undefined = still checking
    const [profile, setProfile] = useState(undefined);
    const location = useLocation();

    useEffect(() => {
        async function fetchSession() {
            const { data: { session } } = await supabase.auth.getSession();
            setSession(session);

            if (session) {
                const { data } = await supabase
                    .from("profiles")
                    .select("role, must_reset_password")
                    .eq("id", session.user.id)
                    .single();
                setProfile(data);
            } else {
                setProfile(null);
            }
        }

        fetchSession();

        const { data: listener } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
            setSession(newSession);
            if (newSession) {
                const { data } = await supabase
                    .from("profiles")
                    .select("role, must_reset_password")
                    .eq("id", newSession.user.id)
                    .single();
                setProfile(data);
            } else {
                setProfile(null);
            }
        });

        return () => listener.subscription.unsubscribe();
    }, []);

    if (session === undefined || profile === undefined) {
        return <div className="min-h-screen flex items-center justify-center text-gray-500">Loading...</div>;
    }

    if (!session) {
        return <Navigate to="/select-role" replace />;
    }

    // Force password reset flow
    if (profile?.must_reset_password && location.pathname !== "/student/set-password") {
        return <Navigate to="/student/set-password" replace />;
    }

    // Role-based route guards
    if (allowedRoles && profile?.role && !allowedRoles.includes(profile.role)) {
        // Redirect to their respective dashboards based on role if unauthorized
        if (profile.role === 'student') return <Navigate to="/student/dashboard" replace />;
        if (profile.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
        if (profile.role === 'committee') return <Navigate to="/committee/dashboard" replace />;
        // Fallback for others
        return <Navigate to="/" replace />;
    }

    return children;
}