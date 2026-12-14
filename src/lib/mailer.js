import nodemailer from "nodemailer";

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function createTransporter() {
    const user = process.env.EMAIL_USER?.trim();
    const pass = process.env.EMAIL_PASS?.replace(/\s+/g, "");

    if (!user || !pass) {
        return null;
    }

    if (process.env.SMTP_HOST) {
        const port = Number(process.env.SMTP_PORT || 587);
        const secure =
            process.env.SMTP_SECURE === "true" || port === 465;

        return nodemailer.createTransport({
            host: process.env.SMTP_HOST.trim(),
            port,
            secure,
            auth: { user, pass },
        });
    }

    return nodemailer.createTransport({
        service: "gmail",
        auth: { user, pass },
    });
}

/**
 * Send employee login credentials from the configured sender email,
 * keeping a copy on the sender/copy address even for demo employee emails.
 */
export async function sendEmployeeCredentialsEmail({
    name,
    email,
    employeeId,
    temporaryPassword,
    isReset = false,
    loginUrl = "",
}) {
    const senderEmail = process.env.EMAIL_USER?.trim();
    const copyRecipient =
        process.env.EMAIL_COPY_TO?.trim() || senderEmail;

    const transporter = createTransporter();

    if (!transporter || !senderEmail) {
        return {
            sent: false,
            error: "EMAIL_USER or EMAIL_PASS is not configured in .env.local.",
        };
    }

    const subject = isReset
        ? `Password Reset Credentials - ${employeeId}`
        : `Welcome! Your Employee Login Credentials - ${employeeId}`;

    const introText = isReset
        ? "Your account password has been reset by the administrator."
        : "Your employee account has been created.";

    const loginLineText = loginUrl ? `\nLogin URL: ${loginUrl}` : "";
    const loginLineHtml = loginUrl
        ? `<p><strong>Login URL:</strong> <a href="${escapeHtml(loginUrl)}">${escapeHtml(loginUrl)}</a></p>`
        : "";

    const text = [
        `Hello ${name},`,
        "",
        introText,
        "",
        `Employee Name: ${name}`,
        `Employee Email: ${email}`,
        `Employee ID: ${employeeId}`,
        `Temporary Password: ${temporaryPassword}`,
        loginLineText,
        "",
        "Please log in and change your temporary password immediately.",
    ]
        .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
        .join("\n");

    const html = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b;">
            <h2 style="margin-bottom: 8px;">${escapeHtml(subject)}</h2>
            <p>Hello <strong>${escapeHtml(name)}</strong>,</p>
            <p>${escapeHtml(introText)}</p>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0;">
                <p style="margin: 4px 0;"><strong>Employee Email:</strong> ${escapeHtml(email)}</p>
                <p style="margin: 4px 0;"><strong>Employee ID:</strong> ${escapeHtml(employeeId)}</p>
                <p style="margin: 4px 0;"><strong>Temporary Password:</strong> ${escapeHtml(temporaryPassword)}</p>
                ${loginLineHtml}
            </div>
            <p>Please log in and change your temporary password immediately.</p>
        </div>
    `;

    const mailOptions = {
        from: senderEmail,
        to: email,
        subject,
        text,
        html,
    };

    if (
        copyRecipient &&
        copyRecipient.toLowerCase() !== email.toLowerCase()
    ) {
        mailOptions.bcc = copyRecipient;
    }

    try {
        await transporter.sendMail(mailOptions);

        return {
            sent: true,
            to: email,
            copyTo: copyRecipient,
        };
    } catch (error) {
        console.error("Send Credentials Email Error:", error);

        return {
            sent: false,
            error: error.message || "Failed to send credentials email.",
        };
    }
}
