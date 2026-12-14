
import Link from "next/link";
import LogoutButton from "../components/LogoutButton";
export default function EmployeeLayout({ children }) {
    return (
        <div className="min-h-screen flex bg-slate-50">

            {/* Sidebar */}
            <aside className="w-64 bg-white border-r border-slate-200 p-5">

                <h2 className="text-xl font-bold text-slate-900 mb-8">
                    Employee Panel
                </h2>

                <nav className="space-y-2">
                    <Link
                        href="/employee"
                        className="block px-4 py-3 rounded-lg text-slate-700 hover:bg-slate-100"
                    >
                        Dashboard
                    </Link>

                    <Link
                        href="/employee/attendance"
                        className="block px-4 py-3 rounded-lg text-slate-700 hover:bg-slate-100"
                    >
                        Attendance
                    </Link>

                    <Link
                        href="/employee/projects"
                        className="block px-4 py-3 rounded-lg text-slate-700 hover:bg-slate-100"
                    >
                        My Projects
                    </Link>

                    <Link
                        href="/employee/tasks"
                        className="block px-4 py-3 rounded-lg text-slate-700 hover:bg-slate-100"
                    >
                        My Tasks
                    </Link>
                </nav>
<div className="mt-auto pt-4 border-t border-slate-200">
    <LogoutButton />
</div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 p-8">
                {children}
            </main>

        </div>
    );
}
