
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import connectDB from "@/lib/db";
import Admin from "@/models/Admin";

export async function POST(request) {
    try {
        await connectDB();

        const { adminId, password } = await request.json();

        if (!adminId || !password) {
            return NextResponse.json(
                { message: "Admin ID and password are required." },
                { status: 400 }
            );
        }

        const admin = await Admin.findOne({
            adminId: adminId.trim(),
        });

        if (!admin) {
            return NextResponse.json(
                { message: "Invalid Admin ID or password." },
                { status: 401 }
            );
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            admin.password
        );

        if (!isPasswordValid) {
            return NextResponse.json(
                { message: "Invalid Admin ID or password." },
                { status: 401 }
            );
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing.");
        }

        const token = jwt.sign(
            {
                id: admin._id.toString(),
                role: "admin",
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        const response = NextResponse.json({
            message: "Admin login successful.",
            admin: {
                adminId: admin.adminId,
                name: admin.name,
                email: admin.email,
                role: admin.role,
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
        console.error("Admin Login Error:", error);

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 }
        );
    }
}
