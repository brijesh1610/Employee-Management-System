
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ChangePassword() {
    const router = useRouter();

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [visiblePasswords, setVisiblePasswords] = useState({
        current: false,
        new: false,
        confirm: false,
    });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const togglePasswordVisibility = (field) => {
        setVisiblePasswords((current) => ({
            ...current,
            [field]: !current[field],
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (newPassword !== confirmPassword) {
            setError("New password and confirm password do not match.");
            return;
        }

        if (newPassword.length < 8) {
            setError("Password must be at least 8 characters.");
            return;
        }

        try {
            setLoading(true);

            const response = await fetch("/api/auth/change-password", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                    currentPassword,
                    newPassword,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.message || "Failed to change password.");
                return;
            }

            alert("Password changed successfully!");

            router.push("/employee");
            router.refresh();

        } catch (error) {
            console.error("Change Password Error:", error);
            setError("Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4">

            <div className="bg-white border border-slate-200 rounded-lg p-8 w-full max-w-md shadow-sm">

                <h1 className="text-2xl font-semibold text-slate-800 mb-2">
                    Change Password
                </h1>

                <p className="text-slate-500 text-sm mb-6">
                    Please change your temporary password to continue.
                </p>

                <form onSubmit={handleSubmit}>

                    <div className="mb-4">
                        <label className="block text-sm font-medium mb-2">
                            Current Password
                        </label>

                        <div className="relative">
                            <input
                                type={visiblePasswords.current ? "text" : "password"}
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                placeholder="Enter current password"
                                required
                                className="w-full border border-slate-300 rounded-md p-3 pr-16 focus:outline-none focus:ring-2 focus:ring-black"
                            />
                            <button
                                type="button"
                                onClick={() => togglePasswordVisibility("current")}
                                aria-label={visiblePasswords.current ? "Hide current password" : "Show current password"}
                                aria-pressed={visiblePasswords.current}
                                className="absolute inset-y-0 right-0 px-3 text-sm text-slate-600 hover:text-slate-900"
                            >
                                {visiblePasswords.current ? "Hide" : "Show"}
                            </button>
                        </div>
                    </div>

                    <div className="mb-4">
                        <label className="block text-sm font-medium mb-2">
                            New Password
                        </label>

                        <div className="relative">
                            <input
                                type={visiblePasswords.new ? "text" : "password"}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="Enter new password"
                                minLength={8}
                                required
                                className="w-full border border-slate-300 rounded-md p-3 pr-16 focus:outline-none focus:ring-2 focus:ring-black"
                            />
                            <button
                                type="button"
                                onClick={() => togglePasswordVisibility("new")}
                                aria-label={visiblePasswords.new ? "Hide new password" : "Show new password"}
                                aria-pressed={visiblePasswords.new}
                                className="absolute inset-y-0 right-0 px-3 text-sm text-slate-600 hover:text-slate-900"
                            >
                                {visiblePasswords.new ? "Hide" : "Show"}
                            </button>
                        </div>
                    </div>

                    <div className="mb-5">
                        <label className="block text-sm font-medium mb-2">
                            Confirm New Password
                        </label>

                        <div className="relative">
                            <input
                                type={visiblePasswords.confirm ? "text" : "password"}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Confirm new password"
                                minLength={8}
                                required
                                className="w-full border border-slate-300 rounded-md p-3 pr-16 focus:outline-none focus:ring-2 focus:ring-black"
                            />
                            <button
                                type="button"
                                onClick={() => togglePasswordVisibility("confirm")}
                                aria-label={visiblePasswords.confirm ? "Hide confirm password" : "Show confirm password"}
                                aria-pressed={visiblePasswords.confirm}
                                className="absolute inset-y-0 right-0 px-3 text-sm text-slate-600 hover:text-slate-900"
                            >
                                {visiblePasswords.confirm ? "Hide" : "Show"}
                            </button>
                        </div>
                    </div>

                    {error && (
                        <p className="text-red-600 text-sm mb-4">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-black hover:bg-gray-800 disabled:bg-gray-500 text-white py-3 rounded-lg font-semibold transition-colors"
                    >
                        {loading ? "Changing Password..." : "Change Password"}
                    </button>

                </form>
            </div>
        </div>
    );
}
