import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/lib/db";
import { getAuthenticatedEmployee } from "@/lib/employee-auth";
import "@/models/Project";
import Task from "@/models/Task";

export async function PATCH(request, { params }) {
    try {
        await connectDB();

        const employee = await getAuthenticatedEmployee(request);

        if (!employee) {
            return NextResponse.json(
                { message: "Unauthorized access." },
                { status: 401 }
            );
        }

        const { id } = await params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json(
                { message: "Invalid task ID." },
                { status: 400 }
            );
        }

        const { status } = await request.json();
        const validStatuses = ["Pending", "In Progress", "Completed"];

        if (!validStatuses.includes(status)) {
            return NextResponse.json(
                { message: "Invalid task status." },
                { status: 400 }
            );
        }

        const task = await Task.findOneAndUpdate(
            { _id: id, employeeId: employee.employeeId },
            { status },
            { new: true, runValidators: true }
        )
            .populate("projectId", "projectName")
            .lean();

        if (!task) {
            return NextResponse.json(
                { message: "Task not found." },
                { status: 404 }
            );
        }

        return NextResponse.json({ task });
    } catch (error) {
        console.error("Update Employee Task Error:", error);

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 }
        );
    }
}
