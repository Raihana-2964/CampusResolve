import { Outlet } from "react-router-dom";
import Sidebar from "../components/admin/Sidebar.jsx";

export default function AdminLayout() {
    return (
        <div className="flex min-h-screen bg-gray-50">
            <Sidebar />
            <main className="flex-1 p-8 overflow-x-hidden">
                <Outlet />
            </main>
        </div>
    );
}