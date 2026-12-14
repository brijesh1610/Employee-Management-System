
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import connectDB from "@/lib/db";
import Task from "@/models/Task";
import Project from "@/models/Project";
import Employee from "@/models/Employee";

// Admin Authentication
function verifyAdmin(request) {
    try {
        const token = request.cookies.get("token")?.value;

        if (!token) {
            return null;
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== "admin") {
            return null;
        }

        return decoded;
    } catch {
        return null;
    }
}

// PUT: Update Task
export async function PUT(request, { params }) {
    try {
        const admin = verifyAdmin(request);

        if (!admin) {
            return NextResponse.json(
                { message: "Unauthorized access" },
                { status: 401 }
            );
        }

        await connectDB();

        const { id } = await params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json(
                { message: "Invalid task ID" },
                { status: 400 }
            );
        }

        const {
            taskTitle,
            description,
            projectId,
            employeeId,
            priority,
            dueDate,
            status,
        } = await request.json();

        // Validate required fields
        if (
            !taskTitle?.trim() ||
            !description?.trim() ||
            !projectId ||
            !employeeId ||
            !dueDate
        ) {
            return NextResponse.json(
                { message: "All required fields must be provided" },
                { status: 400 }
            );
        }

        // Validate priority
        if (!["Low", "Medium", "High"].includes(priority)) {
            return NextResponse.json(
                { message: "Invalid priority" },
                { status: 400 }
            );
        }

        // Validate status
        if (!["Pending", "In Progress", "Completed"].includes(status)) {
            return NextResponse.json(
                { message: "Invalid task status" },
                { status: 400 }
            );
        }

        // Check project
        const project = await Project.findById(projectId);

        if (!project) {
            return NextResponse.json(
                { message: "Project not found" },
                { status: 404 }
            );
        }

        // Check employee
        const employee = await Employee.findOne({
            employeeId,
            isActive: true,
        });

        if (!employee) {
            return NextResponse.json(
                { message: "Active employee not found" },
                { status: 404 }
            );
        }

        // Update task
        const updatedTask = await Task.findByIdAndUpdate(
            id,
            {
                taskTitle: taskTitle.trim(),
                description: description.trim(),
                projectId,
                employeeId,
                priority,
                dueDate,
                status,
            },
            {
                new: true,
                runValidators: true,
            }
        ).populate("projectId", "projectName");

        if (!updatedTask) {
            return NextResponse.json(
                { message: "Task not found" },
                { status: 404 }
            );
        }

        return NextResponse.json(
            {
                message: "Task updated successfully",
                task: updatedTask,
            },
            { status: 200 }
        );

    } catch (error) {
        console.error("Update Task Error:", error);

        return NextResponse.json(
            { message: "Internal server error" },
            { status: 500 }
        );
    }
}

// DELETE: Delete Task
export async function DELETE(request, { params }) {
    try {
        const admin = verifyAdmin(request);

        if (!admin) {
            return NextResponse.json(
                { message: "Unauthorized access" },
                { status: 401 }
            );
        }

        await connectDB();

        const { id } = await params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json(
                { message: "Invalid task ID" },
                { status: 400 }
            );
        }

        const deletedTask = await Task.findByIdAndDelete(id);

        if (!deletedTask) {
            return NextResponse.json(
                { message: "Task not found" },
                { status: 404 }
            );
        }

        return NextResponse.json(
            { message: "Task deleted successfully" },
            { status: 200 }
        );

    } catch (error) {
        console.error("Delete Task Error:", error);

        return NextResponse.json(
            { message: "Internal server error" },
            { status: 500 }
        );
    }
}
