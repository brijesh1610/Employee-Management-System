
"use client";

import { useCallback, useEffect, useState } from "react";

export default function Attendance() {
    const [records, setRecords] = useState([]);
    const [employees, setEmployees] = useState([]);

    const [employeeId, setEmployeeId] = useState("");
    const [date, setDate] = useState("");
    const [checkIn, setCheckIn] = useState("");
    const [checkOut, setCheckOut] = useState("");
    const [status, setStatus] = useState("Present");

    const [searchEmployee, setSearchEmployee] = useState("");
    const [filterDate, setFilterDate] = useState("");

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Fetch attendance records
    const fetchAttendance = useCallback(async () => {
        try {
            setLoading(true);

            const response = await fetch("/api/attendance", {
                method: "GET",
                credentials: "include",
                cache: "no-store",
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to fetch attendance."
                );
            }

            const attendanceRecords = Array.isArray(data)
                ? data
                : data.attendance || data.records || data.data || [];

            setRecords(attendanceRecords);
            setError("");

        } catch (err) {
            console.error("Attendance Fetch Error:", err);
            setError(err.message || "Failed to load attendance.");
        } finally {
            setLoading(false);
        }
    }, []);

    // Fetch employees for dropdown
    const fetchEmployees = useCallback(async () => {
        try {
            const response = await fetch("/api/employees", {
                method: "GET",
                credentials: "include",
                cache: "no-store",
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to fetch employees."
                );
            }

            const employeeList = Array.isArray(data)
                ? data
                : data.employees || data.data || [];

            setEmployees(employeeList);

        } catch (err) {
            console.error("Fetch Employees Error:", err);
            setError(err.message || "Failed to load employees.");
        }
    }, []);

    // Initial data loading
    useEffect(() => {
        let cancelled = false;

        Promise.resolve().then(() => {
            if (!cancelled) {
                fetchAttendance();
                fetchEmployees();
            }
        });

        return () => {
            cancelled = true;
        };
    }, [fetchAttendance, fetchEmployees]);

    // Reset form
    const resetForm = () => {
        setEmployeeId("");
        setDate("");
        setCheckIn("");
        setCheckOut("");
        setStatus("Present");
        setEditingId(null);
    };

    // Edit existing attendance
    const handleEdit = (record) => {
        setEditingId(record._id);
        setEmployeeId(record.employeeId || "");
        setDate(record.date || "");
        setCheckIn(record.checkIn || "");
        setCheckOut(record.checkOut || "");
        setStatus(record.status || "Present");

        setError("");
        setMessage("");

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    // Add or update attendance
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setSubmitting(true);
            setError("");
            setMessage("");

            const attendanceData = {
                employeeId: employeeId.trim(),
                date,
                checkIn,
                checkOut,
                status,
            };

            const response = await fetch(
                editingId
                    ? `/api/attendance/${editingId}`
                    : "/api/attendance",
                {
                    method: editingId ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    credentials: "include",
                    body: JSON.stringify(attendanceData),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    (editingId
                        ? "Failed to update attendance."
                        : "Failed to add attendance.")
                );
            }

            setMessage(
                data.message ||
                (editingId
                    ? "Attendance updated successfully."
                    : "Attendance added successfully.")
            );

            resetForm();
            await fetchAttendance();

        } catch (err) {
            console.error("Attendance Submit Error:", err);
            setError(err.message || "Something went wrong.");
        } finally {
            setSubmitting(false);
        }
    };

    // Filter records
    const filteredRecords = records.filter((record) => {
        const matchesEmployee = record.employeeId
            ?.toLowerCase()
            .includes(searchEmployee.toLowerCase());

        const matchesDate =
            !filterDate || record.date === filterDate;

        return matchesEmployee && matchesDate;
    });

    // Status styling
    const getStatusStyle = (recordStatus) => {
        switch (recordStatus) {
            case "Present":
                return "bg-green-100 text-green-700";

            case "Absent":
                return "bg-red-100 text-red-700";

            case "Half Day":
                return "bg-yellow-100 text-yellow-700";

            case "Leave":
                return "bg-blue-100 text-blue-700";

            default:
                return "bg-slate-100 text-slate-700";
        }
    };

    return (
        <div>

            {/* Header */}
            <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
                <div>
                    <h1 className="text-2xl font-semibold text-slate-800">
                        Attendance
                    </h1>

                    <p className="text-slate-500 mt-1">
                        Manage employee attendance records
                    </p>
                </div>

                <button
                    type="button"
                    onClick={fetchAttendance}
                    disabled={loading}
                    className="bg-slate-800 text-white px-4 py-2 rounded-md hover:bg-slate-700 disabled:opacity-50"
                >
                    {loading ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {/* Error */}
            {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-md mb-5">
                    {error}
                </div>
            )}

            {/* Success Message */}
            {message && (
                <div className="bg-green-50 border border-green-200 text-green-700 p-3 rounded-md mb-5">
                    {message}
                </div>
            )}

            {/* Add / Edit Attendance Form */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 mb-6">

                <h2 className="text-lg font-semibold mb-5">
                    {editingId
                        ? "Edit Attendance Record"
                        : "Add Attendance Record"}
                </h2>

                <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                        {/* Employee Dropdown */}
                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Select Employee
                            </label>

                            <select
                                value={employeeId}
                                onChange={(e) => setEmployeeId(e.target.value)}
                                required
                                className="w-full border border-slate-300 rounded-md p-2"
                            >
                                <option value="">
                                    Select Employee
                                </option>

                                {employees.map((employee) => (
                                    <option
                                        key={employee._id}
                                        value={employee.employeeId}
                                    >
                                        {employee.name} ({employee.employeeId})
                                    </option>
                                ))}
                            </select>

                            {employees.length === 0 && (
                                <p className="text-xs text-red-500 mt-1">
                                    No employees found. Check Employees API.
                                </p>
                            )}
                        </div>

                        {/* Date */}
                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Attendance Date
                            </label>

                            <input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                required
                                className="w-full border border-slate-300 rounded-md p-2"
                            />
                        </div>

                        {/* Check In */}
                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Check-in Time
                            </label>

                            <input
                                type="time"
                                value={checkIn}
                                onChange={(e) => setCheckIn(e.target.value)}
                                className="w-full border border-slate-300 rounded-md p-2"
                            />
                        </div>

                        {/* Check Out */}
                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Check-out Time
                            </label>

                            <input
                                type="time"
                                value={checkOut}
                                onChange={(e) => setCheckOut(e.target.value)}
                                className="w-full border border-slate-300 rounded-md p-2"
                            />
                        </div>

                        {/* Status */}
                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Status
                            </label>

                            <select
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                                className="w-full border border-slate-300 rounded-md p-2"
                            >
                                <option value="Present">Present</option>
                                <option value="Absent">Absent</option>
                                <option value="Half Day">Half Day</option>
                                <option value="Leave">Leave</option>
                            </select>
                        </div>

                    </div>

                    {/* Form Buttons */}
                    <div className="flex flex-wrap gap-3 mt-5">
                        <button
                            type="submit"
                            disabled={submitting || employees.length === 0}
                            className="bg-slate-800 text-white px-5 py-2 rounded-md hover:bg-slate-700 disabled:opacity-50"
                        >
                            {submitting
                                ? "Saving..."
                                : editingId
                                    ? "Update Record"
                                    : "Add Record"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                onClick={resetForm}
                                disabled={submitting}
                                className="border border-slate-300 px-5 py-2 rounded-md hover:bg-slate-100 disabled:opacity-50"
                            >
                                Cancel
                            </button>
                        )}
                    </div>

                </form>
            </div>

            {/* Attendance Table */}
            <div className="bg-white border border-slate-200 rounded-lg p-5">

                <div className="flex flex-wrap justify-between items-center gap-4 mb-5">
                    <h2 className="text-lg font-semibold">
                        Attendance Records
                    </h2>

                    <p className="text-sm text-slate-500">
                        Total Records: {filteredRecords.length}
                    </p>
                </div>

                {/* Filters */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">

                    <input
                        type="text"
                        value={searchEmployee}
                        onChange={(e) => setSearchEmployee(e.target.value)}
                        placeholder="Search by Employee ID"
                        className="w-full border border-slate-300 rounded-md p-2"
                    />

                    <input
                        type="date"
                        value={filterDate}
                        onChange={(e) => setFilterDate(e.target.value)}
                        className="w-full border border-slate-300 rounded-md p-2"
                    />

                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left">

                        <thead>
                            <tr className="border-b border-slate-200 text-slate-600">
                                <th className="p-3">Employee ID</th>
                                <th className="p-3">Date</th>
                                <th className="p-3">Check In</th>
                                <th className="p-3">Check Out</th>
                                <th className="p-3">Status</th>
                                <th className="p-3">Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td
                                        colSpan="6"
                                        className="p-5 text-center text-slate-500"
                                    >
                                        Loading attendance...
                                    </td>
                                </tr>
                            ) : filteredRecords.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="6"
                                        className="p-5 text-center text-slate-500"
                                    >
                                        No attendance records found.
                                    </td>
                                </tr>
                            ) : (
                                filteredRecords.map((record) => (
                                    <tr
                                        key={record._id}
                                        className="border-b border-slate-100"
                                    >
                                        <td className="p-3">
                                            {record.employeeId}
                                        </td>

                                        <td className="p-3">
                                            {record.date}
                                        </td>

                                        <td className="p-3">
                                            {record.checkIn || "-"}
                                        </td>

                                        <td className="p-3">
                                            {record.checkOut || "-"}
                                        </td>

                                        <td className="p-3">
                                            <span
                                                className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusStyle(record.status)}`}
                                            >
                                                {record.status}
                                            </span>
                                        </td>

                                        <td className="p-3">
                                            <button
                                                type="button"
                                                onClick={() => handleEdit(record)}
                                                className="text-blue-600 hover:text-blue-800 font-medium"
                                            >
                                                Edit
                                            </button>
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
