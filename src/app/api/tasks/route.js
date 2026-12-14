
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

import connectDB from "@/lib/db";
import Task from "@/models/Task";
import Project from "@/models/Project";
import Employee from "@/models/Employee";

async function verifyAdmin(request) {
    const token = request.cookies.get("token")?.value;

    if (!token) return false;

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        return decoded.role === "admin";
    } catch {
        return false;
    }
}

// GET: Fetch all tasks
export async function GET(request) {
    try {
        if (!(await verifyAdmin(request))) {
            return NextResponse.json(
                { message: "Unauthorized access." },
                { status: 401 }
            );
        }

        await connectDB();

        const tasks = await Task.find()
            .populate("projectId", "projectName")
            .sort({ createdAt: -1 })
            .lean();

        return NextResponse.json(
            { tasks },
            { status: 200 }
        );

    } catch (error) {
        console.error("Get Tasks Error:", error);

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 }
        );
    }
}

// POST: Create new task
export async function POST(request) {
    try {
        if (!(await verifyAdmin(request))) {
            return NextResponse.json(
                { message: "Unauthorized access." },
                { status: 401 }
            );
        }

        await connectDB();

        const {
            taskTitle,
            description,
            projectId,
            employeeId,
            priority,
            dueDate,
            status,
        } = await request.json();

        if (
            !taskTitle?.trim() ||
            !description?.trim() ||
            !projectId ||
            !employeeId?.trim() ||
            !priority ||
            !dueDate ||
            !status
        ) {
            return NextResponse.json(
                { message: "All fields are required." },
                { status: 400 }
            );
        }

        const validPriorities = ["Low", "Medium", "High"];
        const validStatuses = [
            "Pending",
            "In Progress",
            "Completed",
        ];

        if (!validPriorities.includes(priority)) {
            return NextResponse.json(
                { message: "Invalid task priority." },
                { status: 400 }
            );
        }

        if (!validStatuses.includes(status)) {
            return NextResponse.json(
                { message: "Invalid task status." },
                { status: 400 }
            );
        }

        const project = await Project.findById(projectId);

        if (!project) {
            return NextResponse.json(
                { message: "Project not found." },
                { status: 404 }
            );
        }

        const employee = await Employee.findOne({
            employeeId: employeeId.trim(),
        });

        if (!employee || !employee.isActive) {
            return NextResponse.json(
                { message: "Active employee not found." },
                { status: 404 }
            );
        }

        const task = await Task.create({
            taskTitle: taskTitle.trim(),
            description: description.trim(),
            projectId,
            employeeId: employee.employeeId,
            priority,
            dueDate,
            status,
        });

        const populatedTask = await Task.findById(task._id)
            .populate("projectId", "projectName")
            .lean();

        return NextResponse.json(
            {
                message: "Task created successfully.",
                task: populatedTask,
            },
            { status: 201 }
        );

    } catch (error) {
        console.error("Create Task Error:", error);

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 }
        );
    }
}