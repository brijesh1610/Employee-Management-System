
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomBytes, randomInt } from "node:crypto";

import connectDB from "@/lib/db";
import { sendEmployeeCredentialsEmail } from "@/lib/mailer";
import Attendance from "@/models/Attendance";
import Employee from "@/models/Employee";
import Task from "@/models/Task";


export async function GET(request) {
    try {
        // Verify Admin
        const token = request.cookies.get("token")?.value;

        if (!token) {
            return NextResponse.json(
                { message: "Unauthorized. Please login." },
                { status: 401 }
            );
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing.");
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        if (decoded.role !== "admin") {
            return NextResponse.json(
                { message: "Only Admin can view employees." },
                { status: 403 }
            );
        }

        await connectDB();

        const employees = await Employee.find()
            .select("-password -__v")
            .sort({ createdAt: -1 });

        return NextResponse.json(
            {
                message: "Employees fetched successfully.",
                employees,
            },
            { status: 200 }
        );

    } catch (error) {
        console.error("Get Employees Error:", error);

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

export async function PUT(request) {

    try{
 const token = request.cookies.get("token")?.value;
  if (!token) {
            return NextResponse.json(
                { message: "Unauthorized. Please login." },
                { status: 401 }
            );
        }
         if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing.");
        }

         const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

          if (decoded.role !== "admin") {
            return NextResponse.json(
                { message: "Only Admin can update employees." },
                { status: 403 }
            );
        }
          await connectDB();

            const {
            employeeId,
            name,
            email,
            department,
            designation,
        } = await request.json();


        if (!employeeId || !name?.trim() || !email?.trim()) {
            return NextResponse.json(
                { message: "Employee ID, name and email are required." },
                { status: 400 }
            );
        }

         const normalizedEmail = email.trim().toLowerCase();


           const existingEmployee = await Employee.findOne({
            email: normalizedEmail,
            employeeId: { $ne: employeeId },
        });

          if (existingEmployee) {
            return NextResponse.json(
                { message: "Email already belongs to another employee." },
                { status: 409 }
            );
        }

         const employee = await Employee.findOneAndUpdate(
            { employeeId },
            {
                name: name.trim(),
                email: normalizedEmail,
                department: department?.trim() || "",
                designation: designation?.trim() || "",
            },
            {
                new: true,
                runValidators: true,
            }
        ).select("-password -__v");

          if (!employee) {
            return NextResponse.json(
                { message: "Employee not found." },
                { status: 404 }
            );
        }

        return NextResponse.json({
            message: "Employee updated successfully.",
            employee,
        });
    }catch(error){

                console.error("Update Employee Error:", error);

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

export async function POST(request) {
    try {
        // Verify Admin
        const token = request.cookies.get("token")?.value;

        if (!token) {
            return NextResponse.json(
                { message: "Unauthorized. Please login." },
                { status: 401 }
            );
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing.");
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        if (decoded.role !== "admin") {
            return NextResponse.json(
                { message: "Only Admin can create employees." },
                { status: 403 }
            );
        }

        await connectDB();

        const {
            name,
            email,
            department,
            designation,
        } = await request.json();

        if (!name?.trim() || !email?.trim()) {
            return NextResponse.json(
                { message: "Name and email are required." },
                { status: 400 }
            );
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingEmployee = await Employee.findOne({
            email: normalizedEmail,
        });

        if (existingEmployee) {
            return NextResponse.json(
                { message: "Employee email already exists." },
                { status: 409 }
            );
        }

        // Generate Employee ID and temporary password
        let employeeId;
        let existingId;

        do {
            employeeId = `EMP${randomInt(10000, 99999)}`;

            existingId = await Employee.findOne({ employeeId });
        } while (existingId);

        const temporaryPassword = randomBytes(9).toString("base64url");

        const hashedPassword = await bcrypt.hash(
            temporaryPassword,
            10
        );

        const employee = await Employee.create({
            employeeId,
            name: name.trim(),
            email: normalizedEmail,
            department: department?.trim() || "",
            designation: designation?.trim() || "",
            password: hashedPassword,
            role: "employee",
            isActive: true,
             mustChangePassword: true
        });

        const loginUrl = request.nextUrl?.origin
            ? `${request.nextUrl.origin}/login`
            : "";

        const emailStatus = await sendEmployeeCredentialsEmail({
            name: employee.name,
            email: employee.email,
            employeeId: employee.employeeId,
            temporaryPassword,
            isReset: false,
            loginUrl,
        });

        return NextResponse.json(
            {
                message: "Employee created successfully.",
                employee: {
                    employeeId: employee.employeeId,
                    name: employee.name,
                    email: employee.email,
                    department: employee.department,
                    designation: employee.designation,
                },
                credentials: {
                    employeeId,
                    temporaryPassword,
                },
                emailStatus,
            },
            { status: 201 }
        );

    } catch (error) {
        console.error("Create Employee Error:", error);

        if (error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError") {
            return NextResponse.json(
                { message: "Invalid or expired token. Please login again." },
                { status: 401 }
            );
        }

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 }
        );
    }
}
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

        const { employeeId, isActive } = await request.json();

        if (!employeeId || typeof isActive !== "boolean") {
            return NextResponse.json(
                { message: "Employee ID and valid status are required." },
                { status: 400 }
            );
        }

        const employee = await Employee.findOneAndUpdate(
            { employeeId },
            { isActive },
            { new: true }
        ).select("-password -__v");

        if (!employee) {
            return NextResponse.json(
                { message: "Employee not found." },
                { status: 404 }
            );
        }

        return NextResponse.json({
            message: "Employee status updated successfully.",
            employee
        });

    } catch (error) {
        console.error("Update Employee Status Error:", error);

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

export async function DELETE(request) {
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

        const session = await Employee.startSession();
        let employeeFound = false;

        try {
            await session.withTransaction(async () => {
                employeeFound = false;
                const employee = await Employee.findOne({ employeeId }).session(session);

                if (!employee) {
                    return;
                }

                await Task.deleteMany({
                    employeeId: employee.employeeId,
                }).session(session);
                await Attendance.deleteMany({
                    employeeId: employee.employeeId,
                }).session(session);
                await Employee.deleteOne({
                    _id: employee._id,
                }).session(session);

                employeeFound = true;
            });
        } finally {
            await session.endSession();
        }

        if (!employeeFound) {
            return NextResponse.json(
                { message: "Employee not found." },
                { status: 404 }
            );
        }

        return NextResponse.json({
            message: "Employee and related tasks and attendance deleted successfully.",
        });

    } catch (error) {
        console.error("Delete Employee Error:", error);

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