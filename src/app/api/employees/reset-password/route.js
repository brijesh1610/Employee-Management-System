
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomBytes } from "node:crypto";

import connectDB from "@/lib/db";
import { sendEmployeeCredentialsEmail } from "@/lib/mailer";
import Employee from "@/models/Employee";

export async function PATCH(request) {
    try {
        const token = request.cookies.get("token")?.value;

        if (!token) {
            return NextResponse.json(
                { message: "Unauthorized." },
                { status: 401 }
            );
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== "admin") {
            return NextResponse.json(
                { message: "Access denied." },
                { status: 403 }
            );
        }

        await connectDB();

        const { employeeId } = await request.json();

        if (!employeeId) {
            return NextResponse.json(
                { message: "Employee ID is required." },
                { status: 400 }
            );
        }

        const employee = await Employee.findOne({ employeeId });

        if (!employee) {
            return NextResponse.json(
                { message: "Employee not found." },
                { status: 404 }
            );
        }

        const temporaryPassword = randomBytes(9).toString("base64url");

        employee.password = await bcrypt.hash(temporaryPassword, 10);
        employee.mustChangePassword = true;

        await employee.save();

        const loginUrl = request.nextUrl?.origin
            ? `${request.nextUrl.origin}/login`
            : "";

        const emailStatus = await sendEmployeeCredentialsEmail({
            name: employee.name,
            email: employee.email,
            employeeId: employee.employeeId,
            temporaryPassword,
            isReset: true,
            loginUrl,
        });

        return NextResponse.json({
            message: "Password reset successfully.",
            credentials: {
                employeeId: employee.employeeId,
                temporaryPassword,
            },
            emailStatus,
        });

    } catch (error) {
        console.error("Reset Password Error:", error);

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
            { message: "Internal server error." },
            { status: 500 }
        );
    }
}
