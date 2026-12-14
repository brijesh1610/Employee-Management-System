import Link from "next/link";

import connectDB from "@/lib/db";
import Attendance from "@/models/Attendance";
import Employee from "@/models/Employee";
import Project from "@/models/Project";
import Task from "@/models/Task";

export const dynamic = "force-dynamic";

function getTodayDate() {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
    }).format(new Date());
}

export default async function AdminDashboard() {
    let stats = {
        totalEmployees: 0,
        activeEmployees: 0,
        totalProjects: 0,
        totalTasks: 0,
        pendingTasks: 0,
        todayAttendance: 0,
    };
    let recentTasks = [];
    let recentProjects = [];
    let loadError = "";

    try {
        await connectDB();

        const today = getTodayDate();

        const [
            totalEmployees,
            activeEmployees,
            totalProjects,
            totalTasks,
            pendingTasks,
            todayAttendance,
            latestTasks,
            latestProjects,
        ] = await Promise.all([
            Employee.countDocuments(),
            Employee.countDocuments({ isActive: true }),
            Project.countDocuments(),
            Task.countDocuments(),
            Task.countDocuments({ status: { $ne: "Completed" } }),
            Attendance.countDocuments({
                date: today,
                $or: [
                    { checkIn: { $ne: "" } },
                    { status: { $in: ["Present", "Half Day"] } },
                ],
            }),
            Task.find()
                .populate("projectId", "projectName")
                .sort({ createdAt: -1 })
                .limit(5)
                .lean(),
            Project.find().sort({ createdAt: -1 }).limit(5).lean(),
        ]);

        stats = {
            totalEmployees,
            activeEmployees,
            totalProjects,
            totalTasks,
            pendingTasks,
            todayAttendance,
        };
        recentTasks = latestTasks;
        recentProjects = latestProjects;
    } catch (error) {
        console.error("Admin Dashboard Error:", error);
        loadError = "Unable to load dashboard data right now.";
    }

    const dashboardCards = [
        {
            title: "Total Employees",
            value: String(stats.totalEmployees),
            description: `${stats.activeEmployees} active employees`,
            href: "/admin/employees",
        },
        {
            title: "Total Projects",
            value: String(stats.totalProjects),
            description: "Projects created",
            href: "/admin/projects",
        },
        {
            title: "Total Tasks",
            value: String(stats.totalTasks),
            description: `${stats.pendingTasks} awaiting completion`,
            href: "/admin/tasks",
        },
        {
            title: "Today's Attendance",
            value: String(stats.todayAttendance),
            description: "Employees checked in today",
            href: "/admin/attendance",
        },
    ];

    return (
        <div>
            <h1 className="text-2xl font-semibold text-slate-900">
                Admin Dashboard
            </h1>

            <p className="text-slate-500 mt-2">
                Overview of your organization.
            </p>

            {loadError && (
                <div className="mt-4 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
                    {loadError}
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mt-8">
                {dashboardCards.map((card) => (
                    <Link
                        key={card.title}
                        href={card.href}
                        className="bg-white border border-slate-200 rounded-xl p-6 hover:border-slate-300 transition-colors"
                    >
                        <h2 className="text-sm text-slate-600">
                            {card.title}
                        </h2>

                        <p className="text-2xl font-semibold text-slate-900 mt-3">
                            {card.value}
                        </p>

                        <p className="text-sm text-slate-500 mt-2">
                            {card.description}
                        </p>
                    </Link>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                        <h2 className="font-semibold text-slate-800">
                            Recent Projects
                        </h2>
                        <Link
                            href="/admin/projects"
                            className="text-sm text-slate-600 hover:text-slate-900"
                        >
                            View all
                        </Link>
                    </div>

                    {recentProjects.length === 0 ? (
                        <div className="p-8 text-center text-slate-500 text-sm">
                            No projects created yet.
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {recentProjects.map((project) => (
                                <div
                                    key={project._id.toString()}
                                    className="p-4 flex items-center justify-between gap-4"
                                >
                                    <div>
                                        <p className="font-medium text-slate-800">
                                            {project.projectName}
                                        </p>
                                        <p className="text-xs text-slate-500 mt-1">
                                            {project.startDate} to {project.endDate}
                                        </p>
                                    </div>
                                    <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
                                        {project.status}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                        <h2 className="font-semibold text-slate-800">
                            Recent Tasks
                        </h2>
                        <Link
                            href="/admin/tasks"
                            className="text-sm text-slate-600 hover:text-slate-900"
                        >
                            View all
                        </Link>
                    </div>

                    {recentTasks.length === 0 ? (
                        <div className="p-8 text-center text-slate-500 text-sm">
                            No tasks assigned yet.
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {recentTasks.map((task) => (
                                <div
                                    key={task._id.toString()}
                                    className="p-4 flex items-center justify-between gap-4"
                                >
                                    <div>
                                        <p className="font-medium text-slate-800">
                                            {task.taskTitle}
                                        </p>
                                        <p className="text-xs text-slate-500 mt-1">
                                            {task.projectId?.projectName || "No project"} • {task.employeeId} • Due {task.dueDate}
                                        </p>
                                    </div>
                                    <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
                                        {task.status}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
