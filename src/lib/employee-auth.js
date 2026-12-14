import jwt from "jsonwebtoken";

import Employee from "@/models/Employee";

export async function getAuthenticatedEmployee(request) {
    const token = request.cookies.get("token")?.value;

    if (!token) {
        return null;
    }

    let decoded;

    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        return null;
    }

    if (decoded.role !== "employee" || !decoded.id) {
        return null;
    }

    const employee = await Employee.findById(decoded.id).select(
        "employeeId isActive"
    );

    return employee?.isActive ? employee : null;
}
