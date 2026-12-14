
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

import connectDB from "@/lib/db";
import Attendance from "@/models/Attendance";
import Employee from "@/models/Employee";

async function verifyAdmin(request) {
    const token = request.cookies.get("token")?.value;

    if (!token) {
        return null;
    }

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        return decoded.role === "admin" ? decoded : null;
    } catch {
        return null;
    }
}

// GET: Fetch attendance records
export async function GET(request) {
    try {
        const admin = await verifyAdmin(request);

        if (!admin) {
            return NextResponse.json(
                { message: "Unauthorized access." },
                { status: 401 }
            );
        }

        await connectDB();

        const { searchParams } = new URL(request.url);

        const employeeId = searchParams.get("employeeId");
        const date = searchParams.get("date");

        const filter = {};

        if (employeeId) {
            filter.employeeId = employeeId;
        }

        if (date) {
            filter.date = date;
        }

        const records = await Attendance.find(filter)
            .sort({ date: -1, createdAt: -1 })
            .lean();

        return NextResponse.json(
            { records },
            { status: 200 }
        );

    } catch (error) {
        console.error("Get Attendance Error:", error);

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 }
        );
    }
}

// POST: Add attendance record
export async function POST(request) {
    try {
        const admin = await verifyAdmin(request);

        if (!admin) {
            return NextResponse.json(
                { message: "Unauthorized access." },
                { status: 401 }
            );
        }

        await connectDB();

        const {
            employeeId,
            date,
            checkIn,
            checkOut,
            status,
        } = await request.json();

        if (!employeeId || !date || !status) {
            return NextResponse.json(
                { message: "Employee ID, date and status are required." },
                { status: 400 }
            );
        }

        const validStatuses = [
            "Present",
            "Absent",
            "Half Day",
            "Leave",
        ];

        if (!validStatuses.includes(status)) {
            return NextResponse.json(
                { message: "Invalid attendance status." },
                { status: 400 }
            );
        }

        const employee = await Employee.findOne({
            employeeId: employeeId.trim(),
        });

        if (!employee) {
            return NextResponse.json(
                { message: "Employee not found." },
                { status: 404 }
            );
        }

        const record = await Attendance.create({
            employeeId: employee.employeeId,
            date,
            checkIn: checkIn || "",
            checkOut: checkOut || "",
            status,
        });

        return NextResponse.json(
            {
                message: "Attendance record added successfully.",
                record,
            },
            { status: 201 }
        );

    } catch (error) {
        if (error.code === 11000) {
            return NextResponse.json(
                { message: "Attendance already exists for this employee on this date." },
                { status: 409 }
            );
        }

        console.error("Add Attendance Error:", error);

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 }
        );
    }
}
