
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import connectDB from "@/lib/db";
import Employee from "@/models/Employee";
import Attendance from "@/models/Attendance";

// Today's date (India timezone)
function getTodayDate() {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
    }).format(new Date());
}

// Current time (India timezone)
function getCurrentTime() {
    return new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    }).format(new Date());
}

// Verify employee authentication
async function verifyEmployee(request) {
    const token = request.cookies.get("token")?.value;

    if (!token) {
        throw new Error("Unauthorized");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "employee") {
        throw new Error("Access denied");
    }

    const employee = await Employee.findById(decoded.id);

    if (!employee || !employee.isActive) {
        throw new Error("Employee not found or inactive");
    }

    return employee;
}

// Validate GPS coordinates
function validateLocation(latitude, longitude) {
    return (
        typeof latitude === "number" &&
        typeof longitude === "number" &&
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        latitude >= -90 &&
        latitude <= 90 &&
        longitude >= -180 &&
        longitude <= 180
    );
}

// GET: Employee attendance history
export async function GET(request) {
    try {
        await connectDB();

        const employee = await verifyEmployee(request);

        const attendance = await Attendance.find({
            employeeId: employee.employeeId,
        }).sort({ date: -1 });

        return NextResponse.json(
            { attendance },
            { status: 200 }
        );
    } catch (error) {
        return handleError(error);
    }
}

// POST: Employee Check-in with GPS
export async function POST(request) {
    try {
        await connectDB();

        const employee = await verifyEmployee(request);

        const { latitude, longitude } = await request.json();

        if (!validateLocation(latitude, longitude)) {
            return NextResponse.json(
                { message: "Valid GPS coordinates are required." },
                { status: 400 }
            );
        }

        const today = getTodayDate();

        const existingAttendance = await Attendance.findOne({
            employeeId: employee.employeeId,
            date: today,
        });

        if (existingAttendance) {
            return NextResponse.json(
                { message: "You have already checked in today." },
                { status: 409 }
            );
        }

        const attendance = await Attendance.create({
            employeeId: employee.employeeId,
            date: today,
            checkIn: getCurrentTime(),
            checkInLatitude: latitude,
            checkInLongitude: longitude,
            status: "Present",
        });

        return NextResponse.json(
            {
                message: "Check-in successful.",
                attendance,
            },
            { status: 201 }
        );
    } catch (error) {
        return handleError(error);
    }
}

// PATCH: Employee Check-out with GPS
export async function PATCH(request) {
    try {
        await connectDB();

        const employee = await verifyEmployee(request);

        const { latitude, longitude } = await request.json();

        if (!validateLocation(latitude, longitude)) {
            return NextResponse.json(
                { message: "Valid GPS coordinates are required." },
                { status: 400 }
            );
        }

        const today = getTodayDate();

        const attendance = await Attendance.findOne({
            employeeId: employee.employeeId,
            date: today,
        });

        if (!attendance) {
            return NextResponse.json(
                { message: "Please check in first." },
                { status: 404 }
            );
        }

        if (attendance.checkOut) {
            return NextResponse.json(
                { message: "You have already checked out today." },
                { status: 409 }
            );
        }

        attendance.checkOut = getCurrentTime();
        attendance.checkOutLatitude = latitude;
        attendance.checkOutLongitude = longitude;

        await attendance.save();

        return NextResponse.json(
            {
                message: "Check-out successful.",
                attendance,
            },
            { status: 200 }
        );
    } catch (error) {
        return handleError(error);
    }
}

// Common error handler
function handleError(error) {
    console.error("Employee Attendance API Error:", error);

    if (
        error.message === "Unauthorized" ||
        error.name === "JsonWebTokenError" ||
        error.name === "TokenExpiredError"
    ) {
        return NextResponse.json(
            { message: "Unauthorized. Please login." },
            { status: 401 }
        );
    }

    if (error.message === "Access denied") {
        return NextResponse.json(
            { message: "Access denied. Employee only." },
            { status: 403 }
        );
    }

    if (error.message === "Employee not found or inactive") {
        return NextResponse.json(
            { message: error.message },
            { status: 404 }
        );
    }

    return NextResponse.json(
        { message: "Something went wrong." },
        { status: 500 }
    );
}
