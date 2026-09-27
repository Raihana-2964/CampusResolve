import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient.js";

export default function ProtectedRoute({ children, allowedRoles, committeeOnly }) {
    const [session, setSession] = useState(undefined); // undefined = still checking
    const [profile, setProfile] = useState(undefined);

    useEffect(() => {
        async function fetchSession() {
            const { data: { session } } = await supabase.auth.getSession();
            setSession(session);

            if (session) {
                const { data } = await supabase
                    .from("profiles")
                    .select("role")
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
                    .select("role")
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

    // Committee-only route guard: any role that is NOT student and NOT admin
    if (committeeOnly) {
        if (profile?.role === 'student') return <Navigate to="/student/dashboard" replace />;
        if (profile?.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
        if (!profile?.role) return <Navigate to="/" replace />;
        return children;
    }

    // Role-based route guards for student and admin
    if (allowedRoles && profile?.role && !allowedRoles.includes(profile.role)) {
        if (profile.role === 'student') return <Navigate to="/student/dashboard" replace />;
        if (profile.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
        // Any other role is a committee role
        return <Navigate to="/committee/dashboard" replace />;
    }

    return children;
}