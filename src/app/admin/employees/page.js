
"use client";

import { useState, useEffect } from "react";

export default function Employees() {
    const [employees, setEmployees] = useState([]);
    const [search, setSearch] = useState("");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [designation, setDesignation] = useState("");
    const [department, setDepartment] = useState("");

    const [isEditing, setIsEditing] = useState(false);
    const [editingEmployeeId, setEditingEmployeeId] = useState("");
    

    useEffect(() => {
        const fetchEmployees = async () => {
            try {
                const response = await fetch("/api/employees", {
                    method: "GET",
                    credentials: "include",
                });

                const data = await response.json();

                if (!response.ok) {
                    console.error(data.message);
                    return;
                }

                setEmployees(data.employees);
            } catch (error) {
                console.error("Fetch Employees Error:", error);
            }
        };

        fetchEmployees();
    }, []);

    const handleEdit = (employee) => {
        setIsEditing(true);
        setEditingEmployeeId(employee.employeeId);

        setName(employee.name);
        setEmail(employee.email);
        setDepartment(employee.department);
        setDesignation(employee.designation);
    };

    const handleCancel = () => {
        setIsEditing(false);
        setEditingEmployeeId("");
        setName("");
        setEmail("");
        setDepartment("");
        setDesignation("");
    };
const handleDelete = async (employeeId) => {
    const confirmDelete = window.confirm(
        "Are you sure you want to delete this employee and all their tasks and attendance history?"
    );

    if (!confirmDelete) return;

    try {
        const response = await fetch("/api/employees", {
            method: "DELETE",
            headers: {
                "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({ employeeId }),
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message);
            return;
        }

        setEmployees((prevEmployees) =>
            prevEmployees.filter(
                (emp) => emp.employeeId !== employeeId
            )
        );

        alert("Employee deleted successfully!");

    } catch (error) {
        console.error("Delete Employee Error:", error);
        alert("Something went wrong.");
    }
};
const handleStatusChange = async (employee) => {
    const newStatus = !employee.isActive;

    try {
        const response = await fetch("/api/employees", {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({
                employeeId: employee.employeeId,
                isActive: newStatus,
            }),
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message);
            return;
        }

        setEmployees((prevEmployees) =>
            prevEmployees.map((emp) =>
                emp.employeeId === employee.employeeId
                    ? data.employee
                    : emp
            )
        );

    } catch (error) {
        console.error("Status Update Error:", error);
        alert("Something went wrong.");
    }
};
const formatCredentialsAlert = (title, passwordLabel, data) => {
    const emailInfo = data.emailStatus?.sent
        ? `\nEmail: Sent to ${data.emailStatus.to} (copy saved on ${data.emailStatus.copyTo})`
        : `\nEmail Not Sent: ${data.emailStatus?.error || "Email config missing"}`;

    return `${title}\nEmployee ID: ${data.credentials.employeeId}\n${passwordLabel}: ${data.credentials.temporaryPassword}${emailInfo}`;
};

const handleResetPassword = async (employeeId) => {
    const confirmReset = window.confirm(
        "Are you sure you want to reset this employee's password?"
    );

    if (!confirmReset) return;

    try {
        const response = await fetch("/api/employees/reset-password", {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({ employeeId }),
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message);
            return;
        }
        
        alert(
            formatCredentialsAlert(
                "Password Reset Successfully!",
                "New Password",
                data
            )
        );
    } catch (error) {
        console.error("Reset Password Error:", error);
        alert("Something went wrong.");
    }
};
const filteredEmployees = employees.filter((employee) => {
    const searchValue = search.toLowerCase();

    return (
         employee.employeeId?.toLowerCase().includes(searchValue) ||
        employee.name.toLowerCase().includes(searchValue) ||
        employee.email.toLowerCase().includes(searchValue)
    );
});
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const response = await fetch("/api/employees", {
                method: isEditing ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                    employeeId: editingEmployeeId,
                    name,
                    email,
                    department,
                    designation,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                alert(data.message);
                return;
            }

            if (isEditing) {
                setEmployees((prevEmployees) =>
                    prevEmployees.map((emp) =>
                        emp.employeeId === data.employee.employeeId
                            ? data.employee
                            : emp
                    )
                );

                alert("Employee updated successfully!");
            } else {
                setEmployees((prevEmployees) => [
                    data.employee,
                    ...prevEmployees,
                ]);

                alert(
                    formatCredentialsAlert(
                        "Employee Created!",
                        "Password",
                        data
                    )
                );
            }

            handleCancel();

        } catch (error) {
            console.error("Employee Submit Error:", error);
            alert("Something went wrong.");
        }
    };

    return (
        <div>
            <h1 className="text-2xl font-semibold text-slate-800">
                Employees
            </h1>

            <p className="text-slate-500 mt-1 mb-6">
                Add and manage employees
            </p>

            {/* Add / Edit Employee Form */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 mb-6">

                <h2 className="text-lg font-semibold mb-5">
                    {isEditing ? "Edit Employee" : "Add New Employee"}
                </h2>

                <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Department
                            </label>

                            <input
                                type="text"
                                value={department}
                                onChange={(e) => setDepartment(e.target.value)}
                                placeholder="Enter department"
                                required
                                className="w-full border border-slate-300 rounded-md p-2"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Employee Name
                            </label>

                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Enter employee name"
                                required
                                className="w-full border border-slate-300 rounded-md p-2"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Email
                            </label>

                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter email"
                                required
                                className="w-full border border-slate-300 rounded-md p-2"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Designation
                            </label>

                            <input
                                type="text"
                                value={designation}
                                onChange={(e) => setDesignation(e.target.value)}
                                placeholder="Enter designation"
                                required
                                className="w-full border border-slate-300 rounded-md p-2"
                            />
                        </div>

                    </div>

                    <div className="flex items-center gap-3 mt-6">
                        <button
                            type="submit"
                            className="bg-black hover:bg-gray-800 text-white px-6 py-2.5 rounded-lg font-semibold transition-all duration-200"
                        >
                            {isEditing ? "Update Employee" : "Add Employee"}
                        </button>

                        {isEditing && (
                            <button
                                type="button"
                                onClick={handleCancel}
                                className="bg-gray-200 hover:bg-gray-300 text-black px-6 py-2.5 rounded-lg font-semibold transition-all duration-200"
                            >
                                Cancel
                            </button>
                        )}
                    </div>

                </form>
            </div>

            {/* Employee List */}
            <div className="bg-white border border-slate-200 rounded-lg p-5">

                <h2 className="text-lg font-semibold mb-4">
                    Employee List
                </h2>
                <input
    type="text"
    value={search}
    onChange={(e) => setSearch(e.target.value)}
    placeholder="Search by ID, name or email..."
    className="w-full md:w-80 border border-slate-300 rounded-md p-2 mb-4 focus:outline-none focus:ring-2 focus:ring-black"
/>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">

                        <thead>
                            <tr className="border-b border-slate-200 text-slate-600">
                                <th className="p-3">Employee ID</th>
                                <th className="p-3">Name</th>
                                <th className="p-3">Email</th>
                                <th className="p-3">Department</th>
                                <th className="p-3">Designation</th>
                                <th className="p-3">Status</th>
                                <th className="p-3">Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {employees.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="7"
                                        className="p-4 text-center text-slate-500"
                                    >
                                        No employees added yet.
                                    </td>
                                </tr>
                            ) : filteredEmployees.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="7"
                                        className="p-4 text-center text-slate-500"
                                    >
                                        No matching employees found.
                                    </td>
                                </tr>
                            ) : (
                                filteredEmployees.map((employee) => (
                                    <tr
                                        key={employee.employeeId}
                                        className="border-b border-slate-100"
                                    >
                                        <td className="p-3">
                                            {employee.employeeId}
                                        </td>

                                        <td className="p-3">
                                            {employee.name}
                                        </td>

                                        <td className="p-3">
                                            {employee.email}
                                        </td>

                                        <td className="p-3">
                                            {employee.department}
                                        </td>

                                        <td className="p-3">
                                            {employee.designation}
                                        </td>
<td className="p-3">
    <span
        className={`px-3 py-1 rounded-full text-xs font-semibold ${
            employee.isActive
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
        }`}
    >
        {employee.isActive ? "Active" : "Inactive"}
    </span>

    <button
        type="button"
        onClick={() => handleStatusChange(employee)}
        className="mt-2 bg-black hover:bg-gray-800 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
    >
        {employee.isActive ? "Deactivate" : "Activate"}
    </button>
</td>
                                        <td className="p-3">
                                            <button
                                                type="button"
                                                onClick={() => handleEdit(employee)}
                                                className="bg-black hover:bg-gray-800 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                                            >
                                                Edit
                                            </button>
                                            <button
    type="button"
    onClick={() => handleDelete(employee.employeeId)}
    className="ml-2 bg-black hover:bg-gray-800 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
>
    Delete
</button>
<button
    type="button"
    onClick={() => handleResetPassword(employee.employeeId)}
    className="ml-2 bg-black hover:bg-gray-800 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
>
    Reset Password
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
