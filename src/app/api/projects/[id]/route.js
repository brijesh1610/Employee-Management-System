
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

import connectDB from "@/lib/db";
import Project from "@/models/Project";
import Task from "@/models/Task";

async function verifyAdmin(request) {
    const token = request.cookies.get("token")?.value;

    if (!token) return false;

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        return decoded.role === "admin";
    } catch {
        return false;
    }
}

// PUT: Update project
export async function PUT(request, { params }) {
    try {
        if (!(await verifyAdmin(request))) {
            return NextResponse.json(
                { message: "Unauthorized access." },
                { status: 401 }
            );
        }

        await connectDB();

        const { id } = await params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json(
                { message: "Invalid project ID." },
                { status: 400 }
            );
        }

        const {
            projectName,
            description,
            startDate,
            endDate,
            status,
        } = await request.json();

        if (
            !projectName?.trim() ||
            !description?.trim() ||
            !startDate ||
            !endDate ||
            !status
        ) {
            return NextResponse.json(
                { message: "All fields are required." },
                { status: 400 }
            );
        }

        const validStatuses = [
            "Pending",
            "In Progress",
            "Completed",
        ];

        if (!validStatuses.includes(status)) {
            return NextResponse.json(
                { message: "Invalid project status." },
                { status: 400 }
            );
        }

        if (endDate < startDate) {
            return NextResponse.json(
                { message: "End date cannot be before start date." },
                { status: 400 }
            );
        }

        const project = await Project.findByIdAndUpdate(
            id,
            {
                projectName: projectName.trim(),
                description: description.trim(),
                startDate,
                endDate,
                status,
            },
            {
                new: true,
                runValidators: true,
            }
        );

        if (!project) {
            return NextResponse.json(
                { message: "Project not found." },
                { status: 404 }
            );
        }

        await Task.deleteMany({ projectId: id });

        return NextResponse.json(
            {
                message: "Project updated successfully.",
                project,
            },
            { status: 200 }
        );

    } catch (error) {
        console.error("Update Project Error:", error);

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 }
        );
    }
}

// DELETE: Delete project
export async function DELETE(request, { params }) {
    try {
        if (!(await verifyAdmin(request))) {
            return NextResponse.json(
                { message: "Unauthorized access." },
                { status: 401 }
            );
        }

        await connectDB();

        const { id } = await params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json(
                { message: "Invalid project ID." },
                { status: 400 }
            );
        }

        const project = await Project.findByIdAndDelete(id);

        if (!project) {
            return NextResponse.json(
                { message: "Project not found." },
                { status: 404 }
            );
        }

        await Task.deleteMany({ projectId: id });

        return NextResponse.json(
            { message: "Project deleted successfully." },
            { status: 200 }
        );

    } catch (error) {
        console.error("Delete Project Error:", error);

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 }
        );
    }
}
