
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

export function proxy(request) {
    const token = request.cookies.get("token")?.value;
    const pathname = request.nextUrl.pathname;

    const isAdminRoute = pathname.startsWith("/admin");
    const isEmployeeRoute = pathname.startsWith("/employee");
    const isLoginRoute = pathname === "/login";

    if (!isAdminRoute && !isEmployeeRoute && !isLoginRoute) {
        return NextResponse.next();
    }

    if (!token) {
        if (isLoginRoute) {
            return NextResponse.next();
        }
        return NextResponse.redirect(
            new URL("/login", request.url)
        );
    }

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Admin route protection
        if (isLoginRoute) {
            if (decoded.role === "admin") {
                return NextResponse.redirect(
                    new URL("/admin", request.url)
                );
            }
            if (decoded.role === "employee") {
                const target = decoded.mustChangePassword
                    ? "/employee/change-password"
                    : "/employee";
                return NextResponse.redirect(
                    new URL(target, request.url)
                );
            }
            return NextResponse.next();
        }

        if (isAdminRoute && decoded.role !== "admin") {
            return NextResponse.redirect(
                new URL("/employee", request.url)
            );
        }

        // Employee route protection
        if (isEmployeeRoute && decoded.role !== "employee") {
            return NextResponse.redirect(
                new URL("/admin", request.url)
            );
        }

        // Force password change for employees
        if (
            isEmployeeRoute &&
            decoded.mustChangePassword &&
            pathname !== "/employee/change-password"
        ) {
            return NextResponse.redirect(
                new URL("/employee/change-password", request.url)
            );
        }

        // Prevent normal employees from opening change-password page
        if (
            isEmployeeRoute &&
            !decoded.mustChangePassword &&
            pathname === "/employee/change-password"
        ) {
            return NextResponse.redirect(
                new URL("/employee", request.url)
            );
        }

        return NextResponse.next();

    } catch (error) {
        const response = isLoginRoute
            ? NextResponse.next()
            : NextResponse.redirect(new URL("/login", request.url));

        response.cookies.delete("token");
        return response;
    }
}

export const config = {
    matcher: ["/login", "/admin/:path*", "/employee/:path*"],
};
