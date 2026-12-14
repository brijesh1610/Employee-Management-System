
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

export default function EmployeeTasks() {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updatingTaskId, setUpdatingTaskId] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [priorityFilter, setPriorityFilter] = useState("All");

    // Fetch assigned tasks
    const fetchTasks = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch("/api/employee/tasks", {
                method: "GET",
                credentials: "include",
                cache: "no-store",
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch tasks.");
            }

            setTasks(data.tasks || []);
        } catch (err) {
            console.error("Fetch Tasks Error:", err);
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;

        Promise.resolve().then(() => {
            if (!cancelled) fetchTasks();
        });

        return () => {
            cancelled = true;
        };
    }, [fetchTasks]);

    // Update task status
    const handleStatusChange = async (taskId, newStatus) => {
        try {
            setUpdatingTaskId(taskId);
            setError("");

            const response = await fetch(`/api/employee/tasks/${taskId}`, {
                method: "PATCH",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ status: newStatus }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to update task status.");
            }

            // Update the task in the current UI
            setTasks((previousTasks) =>
                previousTasks.map((task) =>
                    task._id === taskId
                        ? { ...task, status: data.task.status }
                        : task
                )
            );
        } catch (err) {
            console.error("Update Task Error:", err);
            setError(err.message || "Unable to update task status.");
        } finally {
            setUpdatingTaskId("");
        }
    };

    // Task counts
    const totalTasks = tasks.length;

    const pendingTasks = tasks.filter(
        (task) => task.status === "Pending"
    ).length;

    const inProgressTasks = tasks.filter(
        (task) => task.status === "In Progress"
    ).length;

    const completedTasks = tasks.filter(
        (task) => task.status === "Completed"
    ).length;

    // Search and filters
    const filteredTasks = useMemo(() => {
        return tasks.filter((task) => {
            const searchText = search.toLowerCase();

            const matchesSearch =
                task.taskTitle?.toLowerCase().includes(searchText) ||
                task.description?.toLowerCase().includes(searchText) ||
                task.projectId?.projectName?.toLowerCase().includes(searchText);

            const matchesStatus =
                statusFilter === "All" || task.status === statusFilter;

            const matchesPriority =
                priorityFilter === "All" || task.priority === priorityFilter;

            return matchesSearch && matchesStatus && matchesPriority;
        });
    }, [tasks, search, statusFilter, priorityFilter]);

    // Status styles
    const getStatusStyle = (status) => {
        switch (status) {
            case "Completed":
                return "bg-green-100 text-green-700";
            case "In Progress":
                return "bg-blue-100 text-blue-700";
            default:
                return "bg-yellow-100 text-yellow-700";
        }
    };

    // Priority styles
    const getPriorityStyle = (priority) => {
        switch (priority) {
            case "High":
                return "bg-red-100 text-red-700";
            case "Low":
                return "bg-green-100 text-green-700";
            default:
                return "bg-orange-100 text-orange-700";
        }
    };

    return (
        <div className="space-y-6">

            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold text-slate-900">
                        My Tasks
                    </h1>

                    <p className="text-slate-500 mt-2">
                        View and manage your assigned tasks.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={fetchTasks}
                    disabled={loading}
                    className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 disabled:opacity-50"
                >
                    {loading ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {/* Error */}
            {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg flex flex-wrap justify-between gap-3">
                    <p>{error}</p>

                    <button
                        type="button"
                        onClick={fetchTasks}
                        className="font-medium underline"
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* Task Statistics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-sm text-slate-500">Total Tasks</p>
                    <h2 className="text-2xl font-semibold text-slate-900 mt-2">
                        {totalTasks}
                    </h2>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-sm text-slate-500">Pending</p>
                    <h2 className="text-2xl font-semibold text-yellow-600 mt-2">
                        {pendingTasks}
                    </h2>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-sm text-slate-500">In Progress</p>
                    <h2 className="text-2xl font-semibold text-blue-600 mt-2">
                        {inProgressTasks}
                    </h2>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-sm text-slate-500">Completed</p>
                    <h2 className="text-2xl font-semibold text-green-600 mt-2">
                        {completedTasks}
                    </h2>
                </div>

            </div>

            {/* Assigned Tasks */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">

                <div className="p-5 border-b border-slate-200">
                    <h2 className="font-semibold text-slate-800">
                        Assigned Tasks
                    </h2>

                    <p className="text-sm text-slate-500 mt-1">
                        {filteredTasks.length} task(s) found
                    </p>
                </div>

                {/* Search and Filters */}
                <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">

                    <input
                        type="text"
                        placeholder="Search tasks or projects..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-slate-300"
                    />

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                    >
                        <option value="All">All Status</option>
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                    </select>

                    <select
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                    >
                        <option value="All">All Priorities</option>
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                    </select>

                </div>

                {/* Task List */}
                <div className="p-5 pt-0">

                    {loading ? (
                        <div className="py-12 text-center text-slate-500">
                            Loading tasks...
                        </div>
                    ) : error && tasks.length === 0 ? (
                        <div className="py-12 text-center text-slate-500">
                            Unable to load tasks.
                        </div>
                    ) : filteredTasks.length === 0 ? (
                        <div className="py-12 text-center">
                            <h3 className="font-medium text-slate-700">
                                No tasks found
                            </h3>

                            <p className="text-sm text-slate-500 mt-2">
                                Try changing your search or filters.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4">

                            {filteredTasks.map((task) => (
                                <div
                                    key={task._id}
                                    className="border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition"
                                >

                                    {/* Task Header */}
                                    <div className="flex flex-wrap justify-between gap-3">

                                        <div>
                                            <h3 className="font-semibold text-slate-800 text-lg">
                                                {task.taskTitle}
                                            </h3>

                                            <p className="text-sm text-slate-500 mt-2">
                                                {task.description}
                                            </p>
                                        </div>

                                        <div className="flex gap-2 items-start flex-wrap">
                                            <span className={`text-xs px-3 py-1 rounded-full font-medium ${getStatusStyle(task.status)}`}>
                                                {task.status}
                                            </span>

                                            <span className={`text-xs px-3 py-1 rounded-full font-medium ${getPriorityStyle(task.priority)}`}>
                                                {task.priority} Priority
                                            </span>
                                        </div>

                                    </div>

                                    {/* Task Details */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5 pt-4 border-t border-slate-100">

                                        <div>
                                            <p className="text-xs text-slate-500">
                                                Project
                                            </p>

                                            <p className="text-sm font-medium text-slate-800 mt-1">
                                                {task.projectId?.projectName || "N/A"}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-slate-500">
                                                Due Date
                                            </p>

                                            <p className="text-sm font-medium text-slate-800 mt-1">
                                                {task.dueDate || "N/A"}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-slate-500">
                                                Assigned On
                                            </p>

                                            <p className="text-sm font-medium text-slate-800 mt-1">
                                                {task.createdAt
                                                    ? new Date(task.createdAt).toLocaleDateString("en-IN")
                                                    : "N/A"}
                                            </p>
                                        </div>

                                    </div>

                                    {/* Update Status */}
                                    <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                                        <label
                                            htmlFor={`status-${task._id}`}
                                            className="text-sm font-medium text-slate-700"
                                        >
                                            Update Task Status
                                        </label>

                                        <select
                                            id={`status-${task._id}`}
                                            value={task.status}
                                            disabled={updatingTaskId === task._id}
                                            onChange={(e) =>
                                                handleStatusChange(task._id, e.target.value)
                                            }
                                            className="border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-300 disabled:opacity-50"
                                        >
                                            <option value="Pending">Pending</option>
                                            <option value="In Progress">In Progress</option>
                                            <option value="Completed">Completed</option>
                                        </select>

                                        {updatingTaskId === task._id && (
                                            <span className="text-xs text-slate-500">
                                                Updating...
                                            </span>
                                        )}
                                    </div>

                                </div>
                            ))}

                        </div>
                    )}

                </div>
            </div>

        </div>
    );
}
