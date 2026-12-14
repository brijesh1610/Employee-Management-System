
import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema(
    {
        employeeId: {
            type: String,
            required: true,
            trim: true,
        },
        date: {
            type: String,
            required: true,
        },
        checkIn: {
            type: String,
            default: "",
        },
        checkOut: {
            type: String,
            default: "",
        },

        // Check-in GPS location
        checkInLatitude: {
            type: Number,
            default: null,
        },
        checkInLongitude: {
            type: Number,
            default: null,
        },

        // Check-out GPS location
        checkOutLatitude: {
            type: Number,
            default: null,
        },
        checkOutLongitude: {
            type: Number,
            default: null,
        },

        status: {
            type: String,
            enum: ["Present", "Absent", "Half Day", "Leave"],
            default: "Present",
        },
    },
    { timestamps: true }
);

attendanceSchema.index(
    { employeeId: 1, date: 1 },
    { unique: true }
);

export default mongoose.models.Attendance ||
    mongoose.model("Attendance", attendanceSchema);
