
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import connectDB from "@/lib/db";
import Admin from "@/models/Admin";

export async function POST(request) {
    try {
        await connectDB();

        const { adminId, name, email, password } =
            await request.json();

        if (!adminId || !name || !email || !password) {
            return NextResponse.json(
                { message: "All fields are required." },
                { status: 400 }
            );
        }

        const existingAdmin = await Admin.findOne({
            $or: [
                { adminId },
                { email: email.toLowerCase() },
            ],
        });

        if (existingAdmin) {
            return NextResponse.json(
                { message: "Admin already exists." },
                { status: 409 }
            );
        }

        const adminCount = await Admin.countDocuments();

        if (adminCount > 0) {
            return NextResponse.json(
                { message: "Admin registration is closed." },
                { status: 403 }
            );
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const admin = await Admin.create({
            adminId,
            name,
            email: email.toLowerCase(),
            password: hashedPassword,
            role: "admin",
        });

        return NextResponse.json(
            {
                message: "Admin registered successfully.",
                admin: {
                    adminId: admin.adminId,
                    name: admin.name,
                    email: admin.email,
                    role: admin.role,
                },
            },
            { status: 201 }
        );

    } catch (error) {
        console.error("Admin Registration Error:", error);

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 }
        );
    }
}
