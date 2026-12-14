
"use client";

import { useCallback, useEffect, useState } from "react";

export default function EmployeeProjects() {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchProjects = useCallback(async () => {
        try {
            const response = await fetch("/api/employee/projects", {
                method: "GET",
                credentials: "include",
                cache: "no-store",
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch projects");
            }

            setError("");
            setProjects(data.projects || []);
        } catch (err) {
            setError(err.message || "Something went wrong");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        Promise.resolve().then(fetchProjects);
    }, [fetchProjects]);

    if (loading) {
        return <div className="p-6">Loading projects...</div>;
    }

    if (error) {
        return (
            <div className="p-6">
                <p className="text-red-500">{error}</p>
                <button
                    onClick={() => {
                        setLoading(true);
                        setError("");
                        fetchProjects();
                    }}
                    className="mt-3 rounded bg-blue-600 px-4 py-2 text-white"
                >
                    Retry
                </button>
            </div>
        );
    }

    return (
        <div className="p-6">
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">My Projects</h1>
                    <p className="mt-1 text-gray-500">
                        View projects assigned to you.
                    </p>
                </div>

                <button
                    onClick={() => {
                        setLoading(true);
                        fetchProjects();
                    }}
                    className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                >
                    Refresh
                </button>
            </div>

            {projects.length === 0 ? (
                <div className="rounded-lg border p-8 text-center">
                    <h2 className="text-lg font-semibold">
                        No Projects Assigned
                    </h2>
                    <p className="mt-2 text-gray-500">
                        Projects will appear here when tasks are assigned to you.
                    </p>
                </div>
            ) : (
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {projects.map((project) => (
                        <div
                            key={project._id}
                            className="rounded-lg border bg-white p-5 shadow-sm"
                        >
                            <h2 className="text-lg font-semibold">
                                {project.projectName}
                            </h2>

                            <p className="mt-2 text-sm text-gray-600">
                                {project.description}
                            </p>

                            <div className="mt-4">
                                <span className="text-sm font-medium">
                                    Status:{" "}
                                </span>
                                <span
                                    className={`rounded px-2 py-1 text-xs font-medium ${
                                        project.status === "Completed"
                                            ? "bg-green-100 text-green-700"
                                            : project.status === "In Progress"
                                            ? "bg-blue-100 text-blue-700"
                                            : "bg-yellow-100 text-yellow-700"
                                    }`}
                                >
                                    {project.status}
                                </span>
                            </div>

                            <div className="mt-4 space-y-2 text-sm text-gray-500">
                                <p>
                                    Start Date: {project.startDate || "N/A"}
                                </p>
                                <p>
                                    End Date: {project.endDate || "N/A"}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
