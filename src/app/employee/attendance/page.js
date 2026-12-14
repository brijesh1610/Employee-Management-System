
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";


function getCurrentLocation() {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error("Geolocation is not supported by your browser."));
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                resolve({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                });
            },
            (error) => {
                reject(new Error(error.message));
            },
            {
                enableHighAccuracy: true,
                timeout: 20000,
                maximumAge: 0,
            }
        );
    });
}

export default function EmployeeAttendance() {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [checkInAddress, setCheckInAddress] = useState("");
    const [checkOutAddress, setCheckOutAddress] = useState("");

    // Today's date in Indian timezone
    const today = useMemo(() => {
        return new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Kolkata",
        }).format(new Date());
    }, []);

    // Safely parse API response
    const parseResponse = async (response) => {
        const text = await response.text();

        try {
            return text ? JSON.parse(text) : {};
        } catch {
            console.error("Invalid API response:", text);

            throw new Error(
                "API returned HTML instead of JSON. Please check the API route."
            );
        }
    };

    const fetchAddressLabel = useCallback(async (latitude, longitude) => {
        if (typeof latitude !== "number" || typeof longitude !== "number") {
            return "";
        }

        try {
            const res = await fetch(
                `/api/geocode?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`,
                {
                    method: "GET",
                    credentials: "include",
                }
            );

            if (!res.ok) {
                return "";
            }

            const geo = await res.json();
            return geo.display_name || "";
        } catch {
            return "";
        }
    }, []);

    // Fetch employee attendance history
    const fetchAttendance = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch("/api/employee/attendance", {
                method: "GET",
                credentials: "include",
                cache: "no-store",
            });

            const data = await parseResponse(response);

            if (!response.ok) {
                throw new Error(
                    data.message || `Failed to fetch attendance (${response.status})`
                );
            }

            const attendanceRecords = data.attendance || [];
            setRecords(attendanceRecords);

            const todaysEntry = attendanceRecords.find(
                (record) => record.date === today
            );

            if (todaysEntry) {
                const [inAddr, outAddr] = await Promise.all([
                    fetchAddressLabel(
                        todaysEntry.checkInLatitude,
                        todaysEntry.checkInLongitude
                    ),
                    fetchAddressLabel(
                        todaysEntry.checkOutLatitude,
                        todaysEntry.checkOutLongitude
                    ),
                ]);

                setCheckInAddress(inAddr);
                setCheckOutAddress(outAddr);
            } else {
                setCheckInAddress("");
                setCheckOutAddress("");
            }
        } catch (err) {
            console.error("Attendance Fetch Error:", err);
            setError(err.message || "Something went wrong");
        } finally {
            setLoading(false);
        }
    }, [fetchAddressLabel, today]);

    // Initial loading
    useEffect(() => {
        let cancelled = false;

        Promise.resolve().then(() => {
            if (!cancelled) {
                fetchAttendance();
            }
        });

        return () => {
            cancelled = true;
        };
    }, [fetchAttendance]);

    // Today's attendance record
    const todayRecord = records.find(
        (record) => record.date === today
    );

    const checkIn = todayRecord?.checkIn || null;
    const checkOut = todayRecord?.checkOut || null;

    // Check In
   
const handleCheckIn = async () => {
    try {
        setSubmitting(true);
        setError("");
        setMessage("");

        // Get employee's current GPS location
        const location = await getCurrentLocation();

        // Send GPS coordinates to API
        const response = await fetch("/api/employee/attendance", {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                latitude: location.latitude,
                longitude: location.longitude,
            }),
        });

        const data = await parseResponse(response);

        if (!response.ok) {
            throw new Error(data.message || "Check-in failed");
        }

        setMessage(data.message || "Check-in successful");

        await fetchAttendance();

    } catch (err) {
        console.error("Check-in Error:", err);
        setError(err.message || "Check-in failed");
    } finally {
        setSubmitting(false);
    }
};

    // Check Out
    
const handleCheckOut = async () => {
    try {
        setSubmitting(true);
        setError("");
        setMessage("");

        // Get current GPS location
        const location = await getCurrentLocation();

        // Send GPS coordinates to API
        const response = await fetch("/api/employee/attendance", {
            method: "PATCH",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                latitude: location.latitude,
                longitude: location.longitude,
            }),
        });

        const data = await parseResponse(response);

        if (!response.ok) {
            throw new Error(data.message || "Check-out failed");
        }

        setMessage(data.message || "Check-out successful");

        await fetchAttendance();

    } catch (err) {
        console.error("Check-out Error:", err);
        setError(err.message || "Check-out failed");
    } finally {
        setSubmitting(false);
    }
};


    return (
        <div>
            {/* Header */}
            <div className="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 className="text-2xl font-semibold text-slate-900">
                        My Attendance
                    </h1>

                    <p className="text-slate-500 mt-2">
                        Manage your daily attendance.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={fetchAttendance}
                    disabled={loading || submitting}
                    className="border border-slate-300 px-4 py-2 rounded-lg hover:bg-slate-50 disabled:opacity-50"
                >
                    {loading ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {/* Messages */}
            {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-lg mt-5">
                    {error}
                </div>
            )}

            {message && (
                <div className="bg-green-50 border border-green-200 text-green-700 p-3 rounded-lg mt-5">
                    {message}
                </div>
            )}

            {/* Today's Attendance */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 mt-8 max-w-xl">

                <div className="mb-6">
                    <p className="text-sm text-slate-500">
                        Today&apos;s Date
                    </p>

                    <p className="text-lg font-semibold mt-1">
                        {today}
                    </p>
                </div>

                <div className="mb-6">
                    <p className="text-sm text-slate-500">
                        Check In
                    </p>

                    <p className="text-xl font-semibold mt-1">
                        {loading ? "Loading..." : checkIn || "--:--"}
                    </p>

                    {checkInAddress && (
                        <p className="text-xs text-slate-500 mt-1">
                            {checkInAddress}
                        </p>
                    )}
                </div>

                <div className="mb-6">
                    <p className="text-sm text-slate-500">
                        Check Out
                    </p>

                    <p className="text-xl font-semibold mt-1">
                        {loading ? "Loading..." : checkOut || "--:--"}
                    </p>

                    {checkOutAddress && (
                        <p className="text-xs text-slate-500 mt-1">
                            {checkOutAddress}
                        </p>
                    )}
                </div>

                <div className="mb-6">
                    <p className="text-sm text-slate-500">
                        Attendance Status
                    </p>

                    <p className="text-lg font-semibold mt-1">
                        {todayRecord?.status || "Not Marked"}
                    </p>
                </div>

                <div className="flex flex-wrap gap-3">

                    <button
                        type="button"
                        onClick={handleCheckIn}
                        disabled={loading || submitting || !!checkIn}
                        className="bg-slate-900 text-white px-5 py-3 rounded-lg hover:bg-slate-700 disabled:bg-slate-400"
                    >
                        {submitting && !checkIn
                            ? "Processing..."
                            : checkIn
                                ? "Checked In"
                                : "Check In"}
                    </button>

                    <button
                        type="button"
                        onClick={handleCheckOut}
                        disabled={loading || submitting || !checkIn || !!checkOut}
                        className="bg-slate-700 text-white px-5 py-3 rounded-lg hover:bg-slate-600 disabled:bg-slate-400"
                    >
                        {submitting && checkIn && !checkOut
                            ? "Processing..."
                            : checkOut
                                ? "Checked Out"
                                : "Check Out"}
                    </button>

                </div>
            </div>

            {/* Attendance History */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 mt-8">

                <h2 className="text-lg font-semibold text-slate-800 mb-5">
                    Attendance History
                </h2>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">

                        <thead>
                            <tr className="border-b border-slate-200 text-slate-600">
                                <th className="p-3">Date</th>
                                <th className="p-3">Check In</th>
                                <th className="p-3">Check Out</th>
                                <th className="p-3">Status</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="4" className="p-5 text-center text-slate-500">
                                        Loading attendance...
                                    </td>
                                </tr>
                            ) : records.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="p-5 text-center text-slate-500">
                                        No attendance history found.
                                    </td>
                                </tr>
                            ) : (
                                records.map((record) => (
                                    <tr
                                        key={record._id}
                                        className="border-b border-slate-100"
                                    >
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
                                            <span className={`px-3 py-1 rounded-full text-xs ${
                                                record.status === "Present"
                                                    ? "bg-green-100 text-green-700"
                                                    : record.status === "Absent"
                                                        ? "bg-red-100 text-red-700"
                                                        : record.status === "Leave"
                                                            ? "bg-blue-100 text-blue-700"
                                                            : "bg-yellow-100 text-yellow-700"
                                            }`}>
                                                {record.status}
                                            </span>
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
