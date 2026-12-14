
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Login() {
     const [role, setRole] = useState("employee");
    const [employeeId, setEmployeeId] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

  const router = useRouter();
const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!employeeId.trim() || !password.trim()) {
        setError("Please enter your ID and password.");
        return;
    }

    try {
        setLoading(true);
        const endpoint =
            role === "admin"
                ? "/api/auth/login"
                : "/api/auth/employee-login";

        const body =
            role === "admin"
                ? { adminId: employeeId, password }
                : { employeeId, password };

        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify(body),
        });

        const data = await response.json();

        if (!response.ok) {
            setError(data.message || "Login failed.");
            return;
        }

        if (role === "admin") {
            router.push("/admin");
        } else if (data.employee?.mustChangePassword) {
            router.push("/employee/change-password");
        } else {
            router.push("/employee");
        }
        router.refresh();
    } catch (error) {
        setError("Something went wrong. Please try again.");
    } finally {
        setLoading(false);
    }
};


    return (
         <div className="min-h-screen flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-lg p-6 w-full max-w-md">

                <h1 className="text-2xl font-semibold text-slate-800">
                    Login
                </h1>

                <p className="text-slate-500 mt-2 mb-6">
                    Login to your account
                </p>

                <form onSubmit={handleLogin}>

                    <label className="block text-sm font-medium mb-2">
                        Login As
                    </label>

                    <div className="flex gap-3 mb-5">
                        <button
                            type="button"
                            onClick={() => setRole("admin")}
                            className={`w-1/2 py-2 rounded-md border ${
                                role === "admin"
                                    ? "bg-slate-800 text-white border-slate-800"
                                    : "bg-white text-slate-700 border-slate-300"
                            }`}
                        >
                            Admin
                        </button>

                        <button
                            type="button"
                            onClick={() => setRole("employee")}
                            className={`w-1/2 py-2 rounded-md border ${
                                role === "employee"
                                    ? "bg-slate-800 text-white border-slate-800"
                                    : "bg-white text-slate-700 border-slate-300"
                            }`}
                        >
                            Employee
                        </button>
                    </div>

                    <label className="block text-sm font-medium mb-2">
                        {role === "admin" ? "Admin ID" : "Employee ID"}
                    </label>

                    <input
                        type="text"
                        value={employeeId}
                        onChange={(e) => setEmployeeId(e.target.value)}
                        placeholder={`Enter your ${role === "admin" ? "admin" : "employee"} ID`}
                        className="w-full border border-slate-300 rounded-md p-2 mb-4"
                    />

                    <label className="block text-sm font-medium mb-2">
                        Password
                    </label>

                    <div className="relative mb-4">
                        <input
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            className="w-full border border-slate-300 rounded-md p-2 pr-16"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((show) => !show)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            aria-pressed={showPassword}
                            className="absolute inset-y-0 right-0 px-3 text-sm text-slate-600 hover:text-slate-900"
                        >
                            {showPassword ? "Hide" : "Show"}
                        </button>
                    </div>

                    {error && (
                        <p className="text-red-600 text-sm mb-4">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-slate-800 text-white py-2 rounded-md hover:bg-slate-700 disabled:bg-slate-500"
                    >
                        {loading ? "Logging in..." : "Login"}
                    </button>

                </form>
            </div>
        </div>

    );
}
