import { NextResponse } from "next/server";

import connectDB from "@/lib/db";
import { getAuthenticatedEmployee } from "@/lib/employee-auth";
import "@/models/Project";
import Task from "@/models/Task";

export async function GET(request) {
    try {
        await connectDB();

        const employee = await getAuthenticatedEmployee(request);

        if (!employee) {
            return NextResponse.json(
                { message: "Unauthorized access." },
                { status: 401 }
            );
        }

        const tasks = await Task.find({
            employeeId: employee.employeeId,
        })
            .populate("projectId", "projectName")
            .sort({ createdAt: -1 })
            .lean();

        return NextResponse.json({ tasks });
    } catch (error) {
        console.error("Get Employee Tasks Error:", error);

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 }
        );
    }
}
