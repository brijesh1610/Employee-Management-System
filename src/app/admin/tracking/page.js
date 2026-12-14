
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export default function Tracking() {
    const [attendance, setAttendance] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [selectedLocation, setSelectedLocation] = useState(null);
    const [locationAddress, setLocationAddress] = useState(null);
    const [addressLoading, setAddressLoading] = useState(false);
    const [addressError, setAddressError] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const geocodeAbortRef = useRef(null);

    const fetchTracking = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [trackingResponse, employeeResponse] = await Promise.all([
                fetch("/api/tracking", {
                    credentials: "include",
                    cache: "no-store",
                }),
                fetch("/api/employees", {
                    credentials: "include",
                    cache: "no-store",
                }),
            ]);

            const trackingData = await trackingResponse.json();
            const employeeData = await employeeResponse.json();

            if (!trackingResponse.ok) {
                throw new Error(
                    trackingData.message || "Failed to fetch tracking data"
                );
            }

            if (!employeeResponse.ok) {
                throw new Error(
                    employeeData.message || "Failed to fetch employees"
                );
            }

            setAttendance(trackingData.attendance || []);
            setEmployees(employeeData.employees || []);

        } catch (err) {
            console.error("Tracking Error:", err);
            setError(err.message || "Something went wrong");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
    let cancelled = false;

    Promise.resolve().then(() => {
        if (!cancelled) {
            fetchTracking();
        }
    });

    return () => {
        cancelled = true;
    };
}, [fetchTracking]);

    const getEmployeeName = (employeeId) => {
        const employee = employees.find(
            (item) => item.employeeId === employeeId
        );

        return employee?.name || "Unknown";
    };

    const showLocation = async (record, type) => {
        const isCheckIn = type === "checkIn";

        const latitude = isCheckIn
            ? record.checkInLatitude
            : record.checkOutLatitude;

        const longitude = isCheckIn
            ? record.checkInLongitude
            : record.checkOutLongitude;

        if (
            typeof latitude !== "number" ||
            typeof longitude !== "number"
        ) {
            return;
        }

        if (geocodeAbortRef.current) {
            geocodeAbortRef.current.abort();
        }
        const controller = new AbortController();
        geocodeAbortRef.current = controller;

        setSelectedLocation({
            latitude,
            longitude,
            employeeId: record.employeeId,
            type,
            isLive:
                window.isSecureContext &&
                window.location.protocol === "https:" &&
                !["localhost", "127.0.0.1", "::1"].includes(window.location.hostname),
        });
        setLocationAddress(null);
        setAddressError("");
        setAddressLoading(true);

        try {
            const response = await fetch(
                `/api/geocode?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`,
                {
                    method: "GET",
                    credentials: "include",
                    signal: controller.signal,
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to fetch address");
            }

            setLocationAddress(data);
        } catch (err) {
            if (err.name !== "AbortError") {
                console.error("Tracking Geocode Error:", err);
                setAddressError(err.message || "Unable to resolve address");
            }
        } finally {
            if (geocodeAbortRef.current === controller) {
                setAddressLoading(false);
            }
        }
    };

    const formatDate = (date) => {
        if (!date) return "-";

        return new Date(date).toLocaleString("en-IN");
    };

    return (
        <div>
            <div className="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 className="text-2xl font-semibold text-slate-800">
                        GPS Tracking
                    </h1>

                    <p className="text-slate-500 mt-1 mb-6">
                        Monitor employee locations
                    </p>
                </div>

                <button
                    onClick={fetchTracking}
                    disabled={loading}
                    className="border border-slate-300 px-4 py-2 rounded-lg hover:bg-slate-50 disabled:opacity-50"
                >
                    {loading ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-lg mb-5">
                    {error}
                </div>
            )}

            {/* Map Section */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 mb-6">
                <h2 className="text-lg font-semibold mb-4">
                    Employee Location Map
                </h2>

                {selectedLocation ? (
                    <div>
                        <p className="text-sm text-slate-600 mb-3">
                            {selectedLocation.employeeId} -{" "}
                            {selectedLocation.type === "checkIn"
                                ? "Check-in Location"
                                : "Check-out Location"}
                        </p>

                        {/* <iframe
                            title="Employee GPS Location"
                            width="100%"
                            height="350"
                            className="rounded-md border"
                            loading="lazy"
                            src={`https://www.google.com/maps?q=${selectedLocation.latitude},${selectedLocation.longitude}&output=embed`}
                        /> */}

                        <iframe
                            title="Employee GPS Location"
                            width="100%"
                            height="450"
                            className="w-full h-[450px] rounded-md border border-slate-200"
                            loading="lazy"
                            allowFullScreen
                            src={
                                selectedLocation.isLive
                                    ? `https://www.google.com/maps?q=${selectedLocation.latitude},${selectedLocation.longitude}&output=embed`
                                    : undefined
                            }
                        />

                        <p className="text-xs text-slate-500 mt-2">
                            Latitude: {selectedLocation.latitude},
                            Longitude: {selectedLocation.longitude}
                        </p>

                        <div className="mt-3 p-3 rounded-md bg-slate-50 border border-slate-200 text-sm">
                            {addressLoading ? (
                                <p className="text-slate-500">
                                    Loading address...
                                </p>
                            ) : addressError ? (
                                <p className="text-red-600">{addressError}</p>
                            ) : locationAddress?.display_name ? (
                                <div>
                                    <p className="font-medium text-slate-800">
                                        {locationAddress.display_name}
                                    </p>
                                    {(locationAddress.summary?.city ||
                                        locationAddress.summary?.state ||
                                        locationAddress.summary?.postcode) && (
                                        <p className="text-xs text-slate-500 mt-1">
                                            {[
                                                locationAddress.summary?.area,
                                                locationAddress.summary?.city,
                                                locationAddress.summary?.state,
                                                locationAddress.summary?.postcode,
                                            ]
                                                .filter(Boolean)
                                                .join(", ")}
                                        </p>
                                    )}
                                </div>
                            ) : null}
                        </div>
                    </div>
                ) : (
                    <div className="h-72 bg-slate-100 border border-slate-200 rounded-md flex items-center justify-center">
                        <p className="text-slate-500">
                            Select an employee location below to view the map.
                        </p>
                    </div>
                )}
            </div>

            {/* Employee Tracking Table */}
            <div className="bg-white border border-slate-200 rounded-lg p-5">
                <h2 className="text-lg font-semibold mb-4">
                    Employee Tracking Details
                </h2>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-slate-200 text-slate-600">
                                <th className="p-3">Employee ID</th>
                                <th className="p-3">Employee Name</th>
                                <th className="p-3">Date</th>
                                <th className="p-3">Check-in</th>
                                <th className="p-3">Check-out</th>
                                <th className="p-3">Last Updated</th>
                                <th className="p-3">Status</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="7" className="p-5 text-center text-slate-500">
                                        Loading tracking data...
                                    </td>
                                </tr>
                            ) : attendance.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="p-5 text-center text-slate-500">
                                        No GPS tracking data available.
                                    </td>
                                </tr>
                            ) : (
                                attendance.map((record) => (
                                    <tr
                                        key={record._id}
                                        className="border-b border-slate-100"
                                    >
                                        <td className="p-3">
                                            {record.employeeId}
                                        </td>

                                        <td className="p-3">
                                            {getEmployeeName(record.employeeId)}
                                        </td>

                                        <td className="p-3">
                                            {record.date}
                                        </td>

                                        <td className="p-3">
                                            {record.checkInLatitude != null &&
                                            record.checkInLongitude != null ? (
                                                <button
                                                    onClick={() => showLocation(record, "checkIn")}
                                                    className="text-blue-600 hover:underline"
                                                >
                                                    View Location
                                                </button>
                                            ) : "-"}
                                        </td>

                                        <td className="p-3">
                                            {record.checkOutLatitude != null &&
                                            record.checkOutLongitude != null ? (
                                                <button
                                                    onClick={() => showLocation(record, "checkOut")}
                                                    className="text-blue-600 hover:underline"
                                                >
                                                    View Location
                                                </button>
                                            ) : "-"}
                                        </td>

                                        <td className="p-3">
                                            {formatDate(record.updatedAt)}
                                        </td>

                                        <td className="p-3">
                                            <span className="px-3 py-1 rounded-full text-xs bg-green-100 text-green-700">
                                                {record.checkOut
                                                    ? "Checked Out"
                                                    : "Checked In"}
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
