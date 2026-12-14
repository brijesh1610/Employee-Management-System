
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

import connectDB from "../../../../lib/db";
import Employee from "../../../../models/Employee";
import "../../../../models/Project";
import Task from "../../../../models/Task";

export async function GET(request) {
    try {
        await connectDB();

        // Verify employee token
        const token = request.cookies.get("token")?.value;

        if (!token) {
            return NextResponse.json(
                { message: "Unauthorized. Please login." },
                { status: 401 }
            );
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== "employee") {
            return NextResponse.json(
                { message: "Access denied. Employee only." },
                { status: 403 }
            );
        }

        // Find logged-in employee
        const employee = await Employee.findById(decoded.id)
            .select("employeeId isActive");

        if (!employee || !employee.isActive) {
            return NextResponse.json(
                { message: "Employee not found or inactive." },
                { status: 404 }
            );
        }

        // Find tasks assigned to this employee
        const tasks = await Task.find({
            employeeId: employee.employeeId
        })
            .populate("projectId", "projectName description startDate endDate status")
            .sort({ createdAt: -1 });

        // Get unique projects from assigned tasks
        const projectMap = new Map();

        tasks.forEach((task) => {
            if (task.projectId) {
                projectMap.set(
                    task.projectId._id.toString(),
                    task.projectId
                );
            }
        });

        const projects = Array.from(projectMap.values());

        return NextResponse.json(
            {
                message: "Employee projects fetched successfully.",
                projects
            },
            { status: 200 }
        );

    } catch (error) {
        console.error("Employee Projects API Error:", error);

        if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
            return NextResponse.json(
                { message: "Invalid or expired token." },
                { status: 401 }
            );
        }

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 }
        );
    }
}
