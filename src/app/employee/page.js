import { cookies } from "next/headers";
import Link from "next/link";
import jwt from "jsonwebtoken";

import connectDB from "@/lib/db";
import Attendance from "@/models/Attendance";
import Employee from "@/models/Employee";
import "@/models/Project";
import Task from "@/models/Task";

export const dynamic = "force-dynamic";

function getTodayDate() {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
    }).format(new Date());
}

function formatAttendanceCard(record) {
    if (!record) {
        return {
            value: "Not Checked In",
            description: "You have not checked in today",
        };
    }

    if (record.checkIn && record.checkOut) {
        return {
            value: "Checked Out",
            description: `In: ${record.checkIn} • Out: ${record.checkOut}`,
        };
    }

    if (record.checkIn) {
        return {
            value: `Checked In (${record.checkIn})`,
            description: `Status: ${record.status || "Present"}`,
        };
    }

    return {
        value: record.status || "Marked",
        description: "Today's attendance status",
    };
}

export default async function EmployeeDashboard() {
    let employeeName = "";
    let projectCount = 0;
    let pendingTasksCount = 0;
    let attendanceSummary = formatAttendanceCard(null);
    let recentTasks = [];
    let assignedProjects = [];
    let loadError = "";

    try {
        const cookieStore = await cookies();
        const token = cookieStore.get("token")?.value;

        if (!token || !process.env.JWT_SECRET) {
            loadError = "Please login again to view your dashboard.";
        } else {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            if (decoded.role !== "employee" || !decoded.id) {
                loadError = "Unauthorized access.";
            } else {
                await connectDB();

                const employee = await Employee.findById(decoded.id)
                    .select("employeeId name isActive")
                    .lean();

                if (!employee || !employee.isActive) {
                    loadError = "Employee account not found or inactive.";
                } else {
                    employeeName = employee.name;
                    const today = getTodayDate();

                    const [tasks, todayAttendance] = await Promise.all([
                        Task.find({ employeeId: employee.employeeId })
                            .populate(
                                "projectId",
                                "projectName startDate endDate status"
                            )
                            .sort({ createdAt: -1 })
                            .lean(),
                        Attendance.findOne({
                            employeeId: employee.employeeId,
                            date: today,
                        }).lean(),
                    ]);

                    const projectMap = new Map();
                    tasks.forEach((task) => {
                        if (task.projectId?._id) {
                            projectMap.set(
                                task.projectId._id.toString(),
                                task.projectId
                            );
                        }
                    });

                    assignedProjects = Array.from(projectMap.values());
                    projectCount = assignedProjects.length;
                    pendingTasksCount = tasks.filter(
                        (task) => task.status !== "Completed"
                    ).length;
                    recentTasks = tasks.slice(0, 5);
                    attendanceSummary = formatAttendanceCard(todayAttendance);
                }
            }
        }
    } catch (error) {
        console.error("Employee Dashboard Error:", error);
        loadError = "Unable to load dashboard data right now.";
    }

    const dashboardCards = [
        {
            title: "My Projects",
            value: String(projectCount),
            description: "Assigned projects",
            href: "/employee/projects",
        },
        {
            title: "Pending Tasks",
            value: String(pendingTasksCount),
            description: "Tasks waiting for completion",
            href: "/employee/tasks",
        },
        {
            title: "Today's Attendance",
            value: attendanceSummary.value,
            description: attendanceSummary.description,
            href: "/employee/attendance",
        },
    ];

    return (
        <div>
            <h1 className="text-2xl font-semibold text-slate-900">
                Employee Dashboard
            </h1>

            <p className="text-slate-500 mt-2">
                {employeeName
                    ? `Welcome back, ${employeeName}.`
                    : "Welcome to your dashboard."}
            </p>

            {loadError && (
                <div className="mt-4 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
                    {loadError}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-8">
                {dashboardCards.map((card) => (
                    <Link
                        key={card.title}
                        href={card.href}
                        className="bg-white border border-slate-200 rounded-xl p-6 hover:border-slate-300 transition-colors"
                    >
                        <h2 className="text-slate-600 text-sm">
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
                            My Projects
                        </h2>
                        <Link
                            href="/employee/projects"
                            className="text-sm text-slate-600 hover:text-slate-900"
                        >
                            View all
                        </Link>
                    </div>

                    {assignedProjects.length === 0 ? (
                        <div className="p-8 text-center text-slate-500 text-sm">
                            No projects assigned yet.
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {assignedProjects.slice(0, 5).map((project) => (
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
                            My Recent Tasks
                        </h2>
                        <Link
                            href="/employee/tasks"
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
                                            {task.projectId?.projectName || "No project"} • Due {task.dueDate}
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
