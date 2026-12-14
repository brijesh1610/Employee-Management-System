
"use client";

import { useCallback, useEffect, useState } from "react";

export default function Tasks() {
    const [tasks, setTasks] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [projects, setProjects] = useState([]);

    const [taskTitle, setTaskTitle] = useState("");
    const [description, setDescription] = useState("");
    const [employeeId, setEmployeeId] = useState("");
    const [projectId, setProjectId] = useState("");
    const [dueDate, setDueDate] = useState("");
    const [status, setStatus] = useState("Pending");
    const [priority, setPriority] = useState("Medium");

    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [error, setError] = useState("");

    // Extract array from different API response formats
    const getRecords = (data, key) => {
        if (Array.isArray(data)) return data;
        if (Array.isArray(data?.[key])) return data[key];
        if (Array.isArray(data?.data?.[key])) return data.data[key];
        if (Array.isArray(data?.data)) return data.data;

        return [];
    };

    // Fetch Tasks, Employees and Projects
    const fetchData = useCallback(async () => {
        try {
            const endpoints = [
                { key: "tasks", url: "/api/tasks" },
                { key: "employees", url: "/api/employees" },
                { key: "projects", url: "/api/projects" },
            ];

            const results = await Promise.all(
                endpoints.map(async ({ key, url }) => {
                    const response = await fetch(url, {
                        method: "GET",
                        credentials: "include",
                        cache: "no-store",
                    });

                    const text = await response.text();

                    let data;

                    try {
                        data = text ? JSON.parse(text) : {};
                    } catch {
                        throw new Error(`${key} API returned invalid JSON`);
                    }

                    if (!response.ok) {
                        throw new Error(
                            data.message || `${key} API failed (${response.status})`
                        );
                    }

                    return {
                        key,
                        records: getRecords(data, key),
                    };
                })
            );

            results.forEach(({ key, records }) => {
                if (key === "tasks") setTasks(records);
                if (key === "employees") setEmployees(records);
                if (key === "projects") setProjects(records);
            });

            setError("");
        } catch (err) {
            console.error("Fetch Data Error:", err);
            setError(err.message || "Failed to load data");
        } finally {
            setLoading(false);
        }
    }, []);

    // Load data when page opens
    useEffect(() => {
    let cancelled = false;

    Promise.resolve().then(() => {
        if (!cancelled) {
            fetchData();
        }
    });

    return () => {
        cancelled = true;
    };
}, [fetchData]);

    // Reset Form
    const resetForm = () => {
        setTaskTitle("");
        setDescription("");
        setEmployeeId("");
        setProjectId("");
        setDueDate("");
        setStatus("Pending");
        setPriority("Medium");
        setEditingId(null);
    };

    // Safely read API response
    const readResponse = async (response) => {
        const text = await response.text();

        try {
            return text ? JSON.parse(text) : {};
        } catch {
            throw new Error("Server returned an invalid response");
        }
    };

    // Create or Update Task
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setSubmitting(true);
            setError("");

            const taskData = {
                taskTitle: taskTitle.trim(),
                description: description.trim(),
                employeeId,
                projectId,
                dueDate,
                status,
                priority,
            };

            const url = editingId
                ? `/api/tasks/${editingId}`
                : "/api/tasks";

            const method = editingId ? "PUT" : "POST";

            const res = await fetch(url, {
                method,
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify(taskData),
            });

            const data = await readResponse(res);

            if (!res.ok) {
                throw new Error(data.message || "Failed to save task");
            }

            resetForm();
            await fetchData();

        } catch (err) {
            console.error("Save Task Error:", err);
            setError(err.message || "Something went wrong");
        } finally {
            setSubmitting(false);
        }
    };

    // Edit Task
    const handleEdit = (task) => {
        setTaskTitle(task.taskTitle || "");
        setDescription(task.description || "");
        setEmployeeId(task.employeeId || "");

        setProjectId(
            typeof task.projectId === "object"
                ? task.projectId?._id || ""
                : task.projectId || ""
        );

        setDueDate(task.dueDate || "");
        setStatus(task.status || "Pending");
        setPriority(task.priority || "Medium");
        setEditingId(task._id);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    // Delete Task
    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this task?")) {
            return;
        }

        try {
            setDeletingId(id);
            setError("");

            const res = await fetch(`/api/tasks/${id}`, {
                method: "DELETE",
                credentials: "include",
            });

            const data = await readResponse(res);

            if (!res.ok) {
                throw new Error(data.message || "Failed to delete task");
            }

            if (editingId === id) {
                resetForm();
            }

            await fetchData();

        } catch (err) {
            console.error("Delete Task Error:", err);
            setError(err.message || "Something went wrong");
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div>
            <h1 className="text-2xl font-semibold text-slate-800">
                Tasks
            </h1>

            <p className="text-slate-500 mt-1 mb-6">
                Create and assign tasks to employees
            </p>

            {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-md mb-5">
                    {error}
                </div>
            )}

            {/* Add / Edit Task Form */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 mb-6">
                <h2 className="text-lg font-semibold mb-5">
                    {editingId ? "Edit Task" : "Add New Task"}
                </h2>

                <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Task Title
                            </label>

                            <input
                                type="text"
                                value={taskTitle}
                                onChange={(e) => setTaskTitle(e.target.value)}
                                placeholder="Enter task title"
                                required
                                className="w-full border border-slate-300 rounded-md p-2"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Assign Employee
                            </label>

                            <select
                                value={employeeId}
                                onChange={(e) => setEmployeeId(e.target.value)}
                                required
                                className="w-full border border-slate-300 rounded-md p-2"
                            >
                                <option value="">Select Employee</option>

                                {employees
                                    .filter((employee) => employee.isActive !== false)
                                    .map((employee) => (
                                        <option
                                            key={employee._id}
                                            value={employee.employeeId}
                                        >
                                            {employee.name} ({employee.employeeId})
                                        </option>
                                    ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Project Name
                            </label>

                            <select
                                value={projectId}
                                onChange={(e) => setProjectId(e.target.value)}
                                required
                                className="w-full border border-slate-300 rounded-md p-2"
                            >
                                <option value="">Select Project</option>

                                {projects.map((project) => (
                                    <option
                                        key={project._id}
                                        value={project._id}
                                    >
                                        {project.projectName}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Due Date
                            </label>

                            <input
                                type="date"
                                value={dueDate}
                                onChange={(e) => setDueDate(e.target.value)}
                                required
                                className="w-full border border-slate-300 rounded-md p-2"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Priority
                            </label>

                            <select
                                value={priority}
                                onChange={(e) => setPriority(e.target.value)}
                                className="w-full border border-slate-300 rounded-md p-2"
                            >
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Task Status
                            </label>

                            <select
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                                className="w-full border border-slate-300 rounded-md p-2"
                            >
                                <option value="Pending">Pending</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Completed">Completed</option>
                            </select>
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium mb-2">
                                Description
                            </label>

                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Enter task description"
                                required
                                rows="3"
                                className="w-full border border-slate-300 rounded-md p-2"
                            />
                        </div>

                    </div>

                    <div className="flex gap-3 mt-5">
                        <button
                            type="submit"
                            disabled={submitting || loading}
                            className="bg-slate-800 text-white px-5 py-2 rounded-md hover:bg-slate-700 disabled:opacity-50"
                        >
                            {submitting
                                ? "Saving..."
                                : editingId
                                    ? "Update Task"
                                    : "Assign Task"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                onClick={resetForm}
                                className="border border-slate-300 px-5 py-2 rounded-md hover:bg-slate-100"
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>
            </div>

            {/* Task List */}
            <div className="bg-white border border-slate-200 rounded-lg p-5">
                <h2 className="text-lg font-semibold mb-4">
                    Task List
                </h2>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-slate-200 text-slate-600">
                                <th className="p-3">Task</th>
                                <th className="p-3">Employee ID</th>
                                <th className="p-3">Project</th>
                                <th className="p-3">Priority</th>
                                <th className="p-3">Due Date</th>
                                <th className="p-3">Status</th>
                                <th className="p-3">Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="7" className="p-4 text-center text-slate-500">
                                        Loading tasks...
                                    </td>
                                </tr>
                            ) : tasks.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="p-4 text-center text-slate-500">
                                        No tasks assigned yet.
                                    </td>
                                </tr>
                            ) : (
                                tasks.map((task) => (
                                    <tr
                                        key={task._id}
                                        className="border-b border-slate-100"
                                    >
                                        <td className="p-3">
                                            <p className="font-medium">
                                                {task.taskTitle}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {task.description}
                                            </p>
                                        </td>

                                        <td className="p-3">
                                            {task.employeeId}
                                        </td>

                                        <td className="p-3">
                                            {typeof task.projectId === "object"
                                                ? task.projectId?.projectName || "N/A"
                                                : projects.find(
                                                    (project) => project._id === task.projectId
                                                )?.projectName || "N/A"}
                                        </td>

                                        <td className="p-3">
                                            {task.priority}
                                        </td>

                                        <td className="p-3">
                                            {task.dueDate}
                                        </td>

                                        <td className="p-3">
                                            <span
                                                className={`px-2 py-1 rounded text-xs ${
                                                    task.status === "Completed"
                                                        ? "bg-green-100 text-green-700"
                                                        : task.status === "In Progress"
                                                            ? "bg-blue-100 text-blue-700"
                                                            : "bg-yellow-100 text-yellow-700"
                                                }`}
                                            >
                                                {task.status}
                                            </span>
                                        </td>

                                        <td className="p-3">
                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleEdit(task)}
                                                    className="text-blue-600 hover:text-blue-800"
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(task._id)}
                                                    disabled={deletingId === task._id}
                                                    className="text-red-600 hover:text-red-800 disabled:opacity-50"
                                                >
                                                    {deletingId === task._id
                                                        ? "Deleting..."
                                                        : "Delete"}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
