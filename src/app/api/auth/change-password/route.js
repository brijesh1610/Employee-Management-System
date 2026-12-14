
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import connectDB from "@/lib/db";
import Employee from "@/models/Employee";

export async function PATCH(request) {
    try {
        const token = request.cookies.get("token")?.value;

        if (!token) {
            return NextResponse.json(
                { message: "Please login first." },
                { status: 401 }
            );
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing.");
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== "employee") {
            return NextResponse.json(
                { message: "Only employees can change their password." },
                { status: 403 }
            );
        }

        await connectDB();

        const { currentPassword, newPassword } = await request.json();

        if (!currentPassword || !newPassword) {
            return NextResponse.json(
                { message: "Both passwords are required." },
                { status: 400 }
            );
        }

        if (newPassword.length < 8) {
            return NextResponse.json(
                { message: "New password must be at least 8 characters." },
                { status: 400 }
            );
        }

        const employee = await Employee.findById(decoded.id);

        if (!employee || !employee.isActive) {
            return NextResponse.json(
                { message: "Employee account not found or inactive." },
                { status: 403 }
            );
        }

        const isPasswordValid = await bcrypt.compare(
            currentPassword,
            employee.password
        );

        if (!isPasswordValid) {
            return NextResponse.json(
                { message: "Current password is incorrect." },
                { status: 400 }
            );
        }

        employee.password = await bcrypt.hash(newPassword, 10);
        employee.mustChangePassword = false;

        await employee.save();

        const updatedToken = jwt.sign(
            {
                id: employee._id.toString(),
                role: "employee",
                mustChangePassword: false,
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        const response = NextResponse.json({
            message: "Password changed successfully.",
        });

        response.cookies.set("token", updatedToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 60 * 60 * 24,
        });

        return response;

    } catch (error) {
        console.error("Change Password Error:", error);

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
