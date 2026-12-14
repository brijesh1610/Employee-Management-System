
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

import connectDB from "@/lib/db";
import Attendance from "@/models/Attendance";

export async function PUT(request, { params }) {
    try {
        await connectDB();

        const token = request.cookies.get("token")?.value;

        if (!token) {
            return NextResponse.json(
                { message: "Please login first." },
                { status: 401 }
            );
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== "admin") {
            return NextResponse.json(
                { message: "Admin access required." },
                { status: 403 }
            );
        }

        const { id } = await params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json(
                { message: "Invalid attendance ID." },
                { status: 400 }
            );
        }

        const { employeeId, date, checkIn, checkOut, status } =
            await request.json();

        if (!employeeId || !date) {
            return NextResponse.json(
                { message: "Employee ID and date are required." },
                { status: 400 }
            );
        }

        const allowedStatuses = [
            "Present",
            "Absent",
            "Half Day",
            "Leave",
        ];

        if (!allowedStatuses.includes(status)) {
            return NextResponse.json(
                { message: "Invalid attendance status." },
                { status: 400 }
            );
        }

        const updatedRecord = await Attendance.findByIdAndUpdate(
            id,
            {
                employeeId: employeeId.trim(),
                date,
                checkIn: checkIn || "",
                checkOut: checkOut || "",
                status,
            },
            {
                new: true,
                runValidators: true,
            }
        );

        if (!updatedRecord) {
            return NextResponse.json(
                { message: "Attendance record not found." },
                { status: 404 }
            );
        }

        return NextResponse.json(
            {
                message: "Attendance updated successfully.",
                record: updatedRecord,
            },
            { status: 200 }
        );

    } catch (error) {
        console.error("Update Attendance Error:", error);

        if (
            error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError"
        ) {
            return NextResponse.json(
                { message: "Invalid or expired session." },
                { status: 401 }
            );
        }

        if (error.code === 11000) {
            return NextResponse.json(
                { message: "Attendance already exists for this employee and date." },
                { status: 409 }
            );
        }

        return NextResponse.json(
            { message: "Failed to update attendance." },
            { status: 500 }
        );
    }
}
