import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient.js";

export default function ProtectedRoute({ children }) {
    const [session, setSession] = useState(undefined); // undefined = still checking

    useEffect(() => {
        supabase.auth.getSession().then(({ data }) => setSession(data.session));
        const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
            setSession(newSession);
        });
        return () => listener.subscription.unsubscribe();
    }, []);

    if (session === undefined) {
        return <div className="min-h-screen flex items-center justify-center text-gray-500">Loading...</div>;
    }

    if (!session) {
        return <Navigate to="/login/admin" replace />;
    }

    return children;
}