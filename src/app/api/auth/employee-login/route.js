
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import connectDB from "@/lib/db";
import Employee from "@/models/Employee";

export async function POST(request) {
    try {
        await connectDB();

        const { employeeId, password } = await request.json();

        if (!employeeId || !password) {
            return NextResponse.json(
                { message: "Employee ID and password are required." },
                { status: 400 }
            );
        }

        const employee = await Employee.findOne({
            employeeId: employeeId.trim(),
        });

        if (!employee || !employee.isActive) {
            return NextResponse.json(
                { message: "Invalid Employee ID or password." },
                { status: 401 }
            );
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            employee.password
        );

        if (!isPasswordValid) {
            return NextResponse.json(
                { message: "Invalid Employee ID or password." },
                { status: 401 }
            );
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing.");
        }

        const mustChangePassword = Boolean(employee.mustChangePassword);

        const token = jwt.sign(
            {
                id: employee._id.toString(),
                role: "employee",
                mustChangePassword,
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        const response = NextResponse.json({
            message: "Employee login successful.",
            employee: {
                employeeId: employee.employeeId,
                name: employee.name,
                email: employee.email,
                role: employee.role,
                mustChangePassword,
            },
        });

        response.cookies.set("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 60 * 60 * 24,
        });

        return response;

    } catch (error) {
        console.error("Employee Login Error:", error);

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 }
        );
    }
}
