
"use client";

import { useEffect, useState } from "react";

export default function Projects() {
    const [projects, setProjects] = useState([]);

    const [projectName, setProjectName] = useState("");
    const [description, setDescription] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [status, setStatus] = useState("Pending");

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [error, setError] = useState("");
    const [editingId, setEditingId] = useState(null);

    // Reset Form
    const resetForm = () => {
        setProjectName("");
        setDescription("");
        setStartDate("");
        setEndDate("");
        setStatus("Pending");
        setEditingId(null);
    };

    // Fetch Projects
    useEffect(() => {
        const controller = new AbortController();

        const loadProjects = async () => {
            try {
                const response = await fetch("/api/projects", {
                    method: "GET",
                    credentials: "include",
                    cache: "no-store",
                    signal: controller.signal,
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Failed to fetch projects."
                    );
                }

                const projectList = Array.isArray(data)
                    ? data
                    : data.projects || data.data?.projects || [];

                setProjects(projectList);
                setError("");

            } catch (error) {
                if (error.name !== "AbortError") {
                    console.error("Fetch Projects Error:", error);
                    setError(
                        error.message || "Something went wrong."
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        loadProjects();

        return () => {
            controller.abort();
        };
    }, []);

    // Create or Update Project
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (endDate < startDate) {
            alert("End date cannot be before start date.");
            return;
        }

        try {
            setSubmitting(true);
            setError("");

            const response = await fetch(
                editingId
                    ? `/api/projects/${editingId}`
                    : "/api/projects",
                {
                    method: editingId ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    credentials: "include",
                    body: JSON.stringify({
                        projectName,
                        description,
                        startDate,
                        endDate,
                        status,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Project operation failed."
                );
            }

            if (!data.project) {
                throw new Error("Project response is missing.");
            }

            if (editingId) {
                setProjects((prev) =>
                    prev.map((project) =>
                        project._id === editingId
                            ? data.project
                            : project
                    )
                );

                alert("Project updated successfully!");

            } else {
                setProjects((prev) => [
                    data.project,
                    ...prev,
                ]);

                alert("Project created successfully!");
            }

            resetForm();

        } catch (error) {
            console.error("Project Submit Error:", error);
            setError(error.message || "Something went wrong.");

        } finally {
            setSubmitting(false);
        }
    };

    // Edit Project
    const handleEdit = (project) => {
        setEditingId(project._id);
        setProjectName(project.projectName || "");
        setDescription(project.description || "");
        setStartDate(project.startDate || "");
        setEndDate(project.endDate || "");
        setStatus(project.status || "Pending");

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    // Delete Project
    const handleDelete = async (id) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this project and all its tasks?"
        );

        if (!confirmDelete) return;

        try {
            setDeletingId(id);
            setError("");

            const response = await fetch(
                `/api/projects/${id}`,
                {
                    method: "DELETE",
                    credentials: "include",
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to delete project."
                );
            }

            setProjects((prev) =>
                prev.filter((project) => project._id !== id)
            );

            if (editingId === id) {
                resetForm();
            }

            alert("Project deleted successfully!");

        } catch (error) {
            console.error("Delete Project Error:", error);
            setError(error.message || "Something went wrong.");

        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div>
            <h1 className="text-2xl font-semibold text-slate-800">
                Projects
            </h1>

            <p className="text-slate-500 mt-1 mb-6">
                Create and manage projects
            </p>

            {/* Error Message */}
            {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-md mb-5">
                    {error}
                </div>
            )}

            {/* Add / Edit Project Form */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 mb-6">

                <h2 className="text-lg font-semibold mb-5">
                    {editingId ? "Edit Project" : "Add New Project"}
                </h2>

                <form onSubmit={handleSubmit}>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Project Name
                            </label>

                            <input
                                type="text"
                                value={projectName}
                                onChange={(e) =>
                                    setProjectName(e.target.value)
                                }
                                placeholder="Enter project name"
                                required
                                className="w-full border border-slate-300 rounded-md p-2"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Project Status
                            </label>

                            <select
                                value={status}
                                onChange={(e) =>
                                    setStatus(e.target.value)
                                }
                                className="w-full border border-slate-300 rounded-md p-2"
                            >
                                <option value="Pending">Pending</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Completed">Completed</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Start Date
                            </label>

                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) =>
                                    setStartDate(e.target.value)
                                }
                                required
                                className="w-full border border-slate-300 rounded-md p-2"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                End Date
                            </label>

                            <input
                                type="date"
                                value={endDate}
                                min={startDate || undefined}
                                onChange={(e) =>
                                    setEndDate(e.target.value)
                                }
                                required
                                className="w-full border border-slate-300 rounded-md p-2"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium mb-2">
                                Description
                            </label>

                            <textarea
                                value={description}
                                onChange={(e) =>
                                    setDescription(e.target.value)
                                }
                                placeholder="Enter project description"
                                required
                                rows="3"
                                className="w-full border border-slate-300 rounded-md p-2"
                            />
                        </div>

                    </div>

                    <div className="flex gap-3 mt-5">

                        <button
                            type="submit"
                            disabled={submitting}
                            className="bg-slate-800 text-white px-5 py-2 rounded-md hover:bg-slate-700 disabled:opacity-50"
                        >
                            {submitting
                                ? "Saving..."
                                : editingId
                                    ? "Update Project"
                                    : "Add Project"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                onClick={resetForm}
                                disabled={submitting}
                                className="border border-slate-300 text-slate-700 px-5 py-2 rounded-md hover:bg-slate-100"
                            >
                                Cancel
                            </button>
                        )}

                    </div>

                </form>
            </div>

            {/* Project List */}
            <div className="bg-white border border-slate-200 rounded-lg p-5">

                <h2 className="text-lg font-semibold mb-4">
                    Project List
                </h2>

                <div className="overflow-x-auto">

                    <table className="w-full text-left">

                        <thead>
                            <tr className="border-b border-slate-200 text-slate-600">
                                <th className="p-3">Project Name</th>
                                <th className="p-3">Start Date</th>
                                <th className="p-3">End Date</th>
                                <th className="p-3">Status</th>
                                <th className="p-3">Actions</th>
                            </tr>
                        </thead>

                        <tbody>

                            {loading ? (
                                <tr>
                                    <td
                                        colSpan="5"
                                        className="p-4 text-center text-slate-500"
                                    >
                                        Loading projects...
                                    </td>
                                </tr>

                            ) : projects.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="5"
                                        className="p-4 text-center text-slate-500"
                                    >
                                        No projects added yet.
                                    </td>
                                </tr>

                            ) : (
                                projects.map((project) => (
                                    <tr
                                        key={project._id}
                                        className="border-b border-slate-100"
                                    >
                                        <td className="p-3">
                                            {project.projectName}
                                        </td>

                                        <td className="p-3">
                                            {project.startDate}
                                        </td>

                                        <td className="p-3">
                                            {project.endDate}
                                        </td>

                                        <td className="p-3">
                                            {project.status}
                                        </td>

                                        <td className="p-3">
                                            <div className="flex gap-2">

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleEdit(project)
                                                    }
                                                    className="bg-blue-600 text-white px-3 py-1 rounded-md hover:bg-blue-700"
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleDelete(project._id)
                                                    }
                                                    disabled={
                                                        deletingId === project._id
                                                    }
                                                    className="bg-red-600 text-white px-3 py-1 rounded-md hover:bg-red-700 disabled:opacity-50"
                                                >
                                                    {deletingId === project._id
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
