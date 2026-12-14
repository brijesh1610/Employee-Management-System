
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import connectDB from "@/lib/db";
import Attendance from "@/models/Attendance";

export async function GET(request) {
    try {
        await connectDB();

        // Verify admin authentication
        const token = request.cookies.get("token")?.value;

        if (!token) {
            return NextResponse.json(
                { message: "Unauthorized. Please login." },
                { status: 401 }
            );
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== "admin") {
            return NextResponse.json(
                { message: "Admin access only." },
                { status: 403 }
            );
        }

        // Fetch attendance with GPS locations
     const attendance = await Attendance.find({})
    .sort({ date: -1, createdAt: -1 })
    .lean();

        return NextResponse.json(
            {
                message: "Tracking data fetched successfully.",
                attendance,
            },
            { status: 200 }
        );

    } catch (error) {
        console.error("Admin Tracking API Error:", error);

        if (
            error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError"
        ) {
            return NextResponse.json(
                { message: "Invalid or expired token." },
                { status: 401 }
            );
        }

        return NextResponse.json(
            { message: "Failed to fetch tracking data." },
            { status: 500 }
        );
    }
}
