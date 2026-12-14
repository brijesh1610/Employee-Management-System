"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "../components/LogoutButton";

const navItems = [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/employees", label: "Employees" },
    { href: "/admin/projects", label: "Projects" },
    { href: "/admin/tasks", label: "Tasks" },
    { href: "/admin/attendance", label: "Attendance" },
    { href: "/admin/tracking", label: "GPS Tracking" },
];

export default function AdminLayout({ children }) {
    const pathname = usePathname();

    return (
        <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
            {/* Sidebar */}
            <aside className="w-full md:w-60 bg-white border-r border-slate-200 p-5 flex flex-col">
                <h2 className="text-xl font-semibold text-slate-800 mb-8">
                    Admin Panel
                </h2>

                <nav className="flex flex-row flex-wrap md:flex-col gap-2">
                    {navItems.map((item) => {
                        const isActive =
                            item.href === "/admin"
                                ? pathname === "/admin"
                                : pathname.startsWith(item.href);

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`px-4 py-3 rounded-md ${
                                    isActive
                                        ? "bg-slate-100 text-slate-800 font-medium"
                                        : "text-slate-600 hover:bg-slate-100"
                                }`}
                            >
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>

                <div className="mt-auto pt-4 border-t border-slate-200">
                    <LogoutButton />
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 p-6">{children}</main>
        </div>
    );
}
