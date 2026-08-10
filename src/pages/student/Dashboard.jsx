import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient.js";

export default function Dashboard() {
    const [student, setStudent] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const loadStudent = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                navigate("/login/student");
                return;
            }
            const { data, error } = await supabase
                .from("students")
                .select("*")
                .eq("id", user.id)
                .single();

            if (error || !data) {
                console.error(error);
            } else {
                if (data.must_change_password) {
                    navigate("/student/set-password");
                    return;
                }
                setStudent(data);
            }
            setLoading(false);
        };
        loadStudent();
    }, [navigate]);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        navigate("/login/student");
    };

    if (loading) return <p className="p-10 text-center">Loading...</p>;

    return (
        <div className="min-h-screen bg-gray-50 p-10">
            <div className="max-w-2xl mx-auto bg-white rounded-xl shadow p-8">
                <h1 className="text-2xl font-bold text-gray-800 mb-4">
                    Welcome, {student?.name || "Student"}
                </h1>
                <div className="space-y-2 text-gray-600 text-sm">
                    <p><span className="font-medium text-gray-800">USN:</span> {student?.usn}</p>
                    <p><span className="font-medium text-gray-800">Email:</span> {student?.email}</p>
                    <p><span className="font-medium text-gray-800">Department:</span> {student?.department}</p>
                    <p><span className="font-medium text-gray-800">Semester:</span> {student?.semester}</p>
                </div>
                <p className="text-xs text-gray-400 mt-6">
                    Placeholder dashboard — used to confirm login works before building the real one.
                </p>
                <button
                    onClick={handleLogout}
                    className="mt-6 px-4 py-2 text-sm font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                >
                    Logout
                </button>
            </div>
        </div>
    );
}
