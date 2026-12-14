
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LogoutButton() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    const handleLogout = async () => {
        try {
            setLoading(true);

            const response = await fetch("/api/auth/logout", {
                method: "POST",
            });

            if (!response.ok) {
                throw new Error("Logout failed");
            }

            router.push("/login");
            router.refresh();

        } catch (error) {
            console.error(error);
            setLoading(false);
            alert("Unable to logout. Please try again.");
        }
    };

    return (
        <button
            onClick={handleLogout}
            disabled={loading}
            className="w-full text-left px-4 py-2 rounded-md text-red-600 hover:bg-red-50 disabled:opacity-50"
        >
            {loading ? "Logging out..." : "Logout"}
        </button>
    );
}
