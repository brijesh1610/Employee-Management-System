
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

import connectDB from "@/lib/db";
import Project from "@/models/Project";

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

// GET: Fetch all projects
export async function GET(request) {
    try {
        if (!(await verifyAdmin(request))) {
            return NextResponse.json(
                { message: "Unauthorized access." },
                { status: 401 }
            );
        }

        await connectDB();

        const projects = await Project.find()
            .sort({ createdAt: -1 })
            .lean();

        return NextResponse.json(
            { projects },
            { status: 200 }
        );

    } catch (error) {
        console.error("Get Projects Error:", error);

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 }
        );
    }
}

// POST: Create new project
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

        const project = await Project.create({
            projectName: projectName.trim(),
            description: description.trim(),
            startDate,
            endDate,
            status,
        });

        return NextResponse.json(
            {
                message: "Project created successfully.",
                project,
            },
            { status: 201 }
        );

    } catch (error) {
        console.error("Create Project Error:", error);

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 }
        );
    }
}
